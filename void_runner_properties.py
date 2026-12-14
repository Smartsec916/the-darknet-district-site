"""Residential unit assignments shared by the property inspector and live NPC publishing."""
from functools import lru_cache
import hashlib
import re

from void_runner_drafts import DraftError, inventory


def registry_ref(db):
    return db.collection('vr_property_registry').document('units')


def npc_units(content):
    result = {}
    housing = inventory()['apartments']
    characters = {**housing.get('districtPair', {}), **housing.get('residents', {}), **housing.get('highQuayHomes', {}), **((content or {}).get('characters') or {})}
    for npc, character in characters.items():
        home = character.get('residence') or {}
        if home.get('door') and type(home.get('slot')) is int:
            result.setdefault(f"residence/{home['door']}/{home['slot']}", set()).add(npc)
    return result


def validate_new_npc_units(before, after, players):
    previous = npc_units(before)
    reserved = mission_entrances(after)
    newly_reserved = reserved - mission_entrances(before)
    if any(unit.split('/')[1] in newly_reserved for unit in players):
        raise DraftError('A new mission entrance is assigned to player housing. Choose another entrance.', 409)
    for unit, occupants in npc_units(after).items():
        if occupants - previous.get(unit, set()) and (len(occupants) > 1 or unit in players or unit.split('/')[1] in reserved):
            raise DraftError('The apartment is assigned or its entrance is reserved. Choose an available unit.', 409)


def assignments(db):
    record = registry_ref(db).get().to_dict() or {}
    return {'revision': record.get('revision', 0), 'units': record.get('units', {}), 'encounterHomes': record.get('encounterHomes', {})}


def update_encounter_homes(db, tx, editor, identity, graph):
    """Reserve published cast residences in the same transaction as the encounter."""
    from void_runner_drafts import refs as draft_refs
    import void_runner_live_content as live
    ref = registry_ref(db)
    registry = ref.get(transaction=tx).to_dict() or {}
    previous = registry.get('encounterHomes', {})
    homes = {unit: home for unit, home in previous.items() if home['encounter'] != identity}
    visits = [node['visit'] for node in (graph or {}).get('nodes', []) if node.get('visit')]
    if visits:
        state = live._state_ref(db).get(transaction=tx).to_dict() or {}
        version = state.get('live', 0)
        content = (live._version_ref(db, version).get(transaction=tx).to_dict() or {}).get('content') if version else {}
        _, draft_ref = draft_refs(db, editor, 'mission-editor-workspace')
        draft = draft_ref.get(transaction=tx).to_dict() or {}
        bundle = (draft.get('document') or {}).get('data', {}).get('bundle', {})
        occupied = set(registry.get('units', {})) | set(homes) | set(npc_units(content)) | set(npc_units(bundle))
        reserved = mission_entrances(content) | mission_entrances(bundle)
        residents = [{'id': actor['id'], 'name': actor['name']} for actor in graph['cast']]
        for visit in visits:
            door, slot = visit['door'], visit['slot']
            unit = f'residence/{door}/{slot}'
            if unit in occupied or door in reserved:
                raise DraftError('The cast apartment is occupied or reserved. Choose another unit.', 409)
            homes[unit] = {'encounter': identity, 'residents': residents}
    if homes != previous:
        tx.set(ref, {**registry, 'encounterHomes': homes, 'revision': registry.get('revision', 0) + 1})


def mission_entrances(content):
    result = set(inventory().get('shippedMissionEntrances', []))
    for tree in (content or {}).get('trees', []):
        for mission in tree.get('missions', []):
            for apartment in mission.get('apartments', []):
                result.add(apartment.get('door'))
            for objective in mission.get('objectives', []):
                access = objective.get('ap', '')
                if objective.get('kind') == 'hack' and isinstance(access, str) and access in inventory()['apartments']['doors']:
                    result.add(access)
    return result



def policy():
    import json
    from pathlib import Path
    return json.loads((Path(__file__).parent / 'void-runner' / 'residency-policy.json').read_text(encoding='utf-8'))


@lru_cache(maxsize=1)
def shipped_encounter_units():
    # Cast visits are registered lazily on first play. A new world may not
    # have an encounterHomes document yet. Keep shipped locations in reserve.
    from void_runner_encounters import BUILTIN_CAST, cast_seed
    return frozenset(
        f"residence/{node['visit']['door']}/{node['visit']['slot']}"
        for identity in BUILTIN_CAST
        for node in cast_seed(identity).get('nodes', [])
        if node.get('visit')
    )


def listings(config, rec, content):
    excluded = set(rec.get('units', {})) | set(rec.get('encounterHomes', {})) | set(npc_units(content))
    excluded.update(shipped_encounter_units())
    reserved = mission_entrances(content)
    doors = inventory()['apartments']['doors']
    for entrance, slots in config['buildings'].items():
        door = doors.get(entrance)
        if (not door or entrance in reserved or door.get('family') != 'city'
                or door.get('style') not in ('normal', 'luxury')):
            continue
        city = {'low-quay': 'Low Quay', 'high-quay': 'High Quay'}.get(door['quarter'], 'NeoChinatown')
        for slot in sorted(set(slots)):
            unit = f'residence/{entrance}/{slot}'
            if type(slot) is int and 0 <= slot < 10 and unit not in excluded:
                yield dict(unit=unit, city=city, system='Tessaly' if city=='NeoChinatown' else 'Stale',
                           door=entrance, building=door['number'], number=101+slot, style=door['style'])


def _eligible(account):
    save = (account or {}).get('save') or {}
    flags = (save.get('story') or {}).get('flags') or {}
    return (save.get('location') == 'low-quay' and flags.get('districtBadge') is True
            and not flags.get('podWakePending') and not save.get('travel'))


def residency(db, uid, body):
    """Return only this player's home and vacant units. Never accept a target user."""
    from firebase_admin import firestore
    import void_runner_items as items
    import void_runner_live_content as live
    if not isinstance(body, dict):
        raise DraftError('Select one listed apartment.')
    body = dict(body)
    visit = None
    if 'localJourney' in body:
        # A local campaign may be ahead of the optional cloud backup. Validate
        # with the same rules, without changing the account save or revision.
        from void_runner_api import clean_save
        visit = {'save': clean_save(body.pop('localJourney'))}
        if not _eligible(visit):
            raise DraftError('Visit the housing desk in the Quays after the pod introduction.', 409)
    if set(body) not in (set(), {'revision', 'unit'}):
        raise DraftError('Select one listed apartment.')
    owner = items._tag(uid)
    if body:
        assign(db, dict(body, player=uid), uid, self_service=True, visit=visit)
    config = policy()

    @firestore.transactional
    def view(tx):
        rec = registry_ref(db).get(transaction=tx).to_dict() or {}
        account = db.collection('vr_players').document(owner).get(transaction=tx).to_dict()
        eligible = bool(account) and _eligible(visit or account)
        result = dict(revision=rec.get('revision', 0), eligible=eligible, available=[], home=None,
                      walkMetres=config['walkMetres'], arrivalSeconds=config['arrivalSeconds'])
        owned = [unit for unit, tenant in rec.get('units', {}).items() if tenant.get('owner') == owner]
        if owned:
            result['assigned'] = True
            bag = items._clean_player(items._player_ref(db, uid).get(transaction=tx).to_dict())
            for unit in sorted(owned):
                if not rec['units'][unit].get('permanent'):
                    continue
                card = bag['cards'].get(hashlib.sha256(('resident/' + unit).encode()).hexdigest())
                if card and card.get('issuedTo') == owner and unit in card.get('doors', []):
                    result['home'] = unit
                    break
        elif eligible:
            version = (live._state_ref(db).get(transaction=tx).to_dict() or {}).get('live', 0)
            content = (live._version_ref(db, version).get(transaction=tx).to_dict() or {}).get('content') if version else {}
            result['available'] = list(listings(config, rec, content))
        return result
    return view(db.transaction())


def assign(db, body, editor, *, self_service=False, visit=None):
    from firebase_admin import firestore
    import void_runner_live_content as live
    import void_runner_items as items
    if not isinstance(body, dict) or set(body) != {'revision', 'unit', 'player'} or type(body['revision']) is not int:
        raise DraftError('Select an apartment and a saved player account.')
    unit, player = body['unit'], body['player']
    if not isinstance(unit, str) or not re.fullmatch(r'residence/[a-z0-9-]+/(0|[1-9][0-9]?)', unit):
        raise DraftError('Choose a registered residential unit.')
    _, entrance, slot = unit.split('/')
    door = inventory()['apartments']['doors'].get(entrance, {})
    family = door.get('family')
    if family not in ('city', 'container') or int(slot) >= (4 if family == 'container' else 10):
        raise DraftError('Choose an apartment in a residential building.')
    if player is not None and (not isinstance(player, str) or not re.fullmatch('[A-Za-z0-9_-]{1,128}', player)):
        raise DraftError('Choose a valid player account.')
    ref = registry_ref(db)

    @firestore.transactional
    def write(tx):
        rec = ref.get(transaction=tx).to_dict() or {}
        revision, units = rec.get('revision', 0), dict(rec.get('units', {}))
        if self_service:
            owner = hashlib.sha256(player.encode()).hexdigest()
            existing = [key for key, tenant in units.items() if tenant['owner'] == owner]
            if unit in existing:
                return rec  # retry after losing the confirmation response
            if existing:
                raise DraftError('You already have a permanent home.', 409)
        if revision != body['revision']:
            raise DraftError('Assignments changed. Refresh the map before editing.', 409)
        card_id = hashlib.sha256(('resident/' + unit).encode()).hexdigest()
        if player is None:
            previous = units.pop(unit, None)
            if previous:
                holder = db.collection(items.PLAYERS).document(previous['owner'])
                bag = items._clean_player(holder.get(transaction=tx).to_dict())
                bag['cards'].pop(card_id, None)
                tx.set(holder, bag)
        else:
            owner = hashlib.sha256(player.encode()).hexdigest()
            if unit in units and units[unit]['owner'] != owner:
                raise DraftError('Release the existing assignment before reassigning this apartment.', 409)
            state = live._state_ref(db).get(transaction=tx).to_dict() or {}
            version = state.get('live', 0)
            content = (live._version_ref(db, version).get(transaction=tx).to_dict() or {}).get('content') if version else {}
            from void_runner_drafts import refs
            _, draft_ref = refs(db, editor, 'mission-editor-workspace')
            draft = draft_ref.get(transaction=tx).to_dict() or {}
            bundle = (draft.get('document') or {}).get('data', {}).get('bundle', {})
            if entrance in mission_entrances(content) or entrance in mission_entrances(bundle):
                raise DraftError('This street entrance is reserved by a mission.', 409)
            if unit in rec.get('encounterHomes', {}) or unit in npc_units(content) or unit in npc_units(bundle):
                raise DraftError('An NPC already resides in this unit.', 409)
            account = db.collection('vr_players').document(owner).get(transaction=tx).to_dict()
            if not account:
                raise DraftError('The player needs a saved campaign.', 404)
            if self_service:
                if not _eligible(visit or account):
                    raise DraftError('Reach the Quays and save your campaign first.', 409)
                if not any(row['unit'] == unit for row in listings(policy(), rec, content)):
                    raise DraftError('This apartment is not offered for residency.', 409)
            units[unit] = {'owner': owner, 'name': account.get('handle') or 'Player resident'}
            if self_service or rec.get('units', {}).get(unit, {}).get('permanent'):
                units[unit]['permanent'] = True
            holder = items._player_ref(db, player)
            bag = items._clean_player(holder.get(transaction=tx).to_dict())
            number = int(slot) + (1 if family == 'container' else 101)
            bag['cards'][card_id] = {
                'id': card_id, 'template': 'resident-access', 'name': 'Apartment ' + str(number) + ' keycard',
                'icon': '▣', 'description': 'Residential access', 'notes': '', 'issuedTo': owner,
                'doors': [entrance, unit], 'expires': 0, 'bearer': False,
                'droppable': False, 'transferable': False, 'pickup': False
            }
            tx.set(holder, bag)
        result = {**rec, 'units': units, 'revision': revision + 1}
        tx.set(ref, result)
        return result
    return write(db.transaction())
