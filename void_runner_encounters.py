"""Developer-authored encounters. Public readers see only the published graph."""
import json
from copy import deepcopy
import re
import secrets
import time
from pathlib import Path

from void_runner_drafts import DraftError
from void_runner_items import _int, _num, _plain
import void_runner_items as items


KINDS = {'trigger', 'move', 'item', 'choice', 'animation', 'location', 'cast', 'end'}


def identifier(value):
    return isinstance(value, str) and re.fullmatch('[a-z][a-z0-9-]{0,63}', value) is not None


def validate_playlists(dialogue, decision, poses=()):
    by_id = {row['id']: row for row in dialogue}
    sections = {key: [] for key in ('opening', 'remaining', 'free', 'be_kade', 'wait')}
    sections.update({pose: [] for pose in poses})
    arrival = 'remaining' if decision == 'before' else 'opening'
    owned = set()
    for row in dialogue:
        key = row['id']
        pose = key.rsplit('_', 1)[0]
        if pose in poses:
            sections[pose].append(row)
        elif key.startswith('lace_arrival_'):
            sections[arrival].append(row)
            if key == decision:
                arrival = 'remaining'
        else:
            for section in ('free', 'be_kade', 'wait'):
                if key.startswith('lace_' + section + '_'):
                    sections[section].append(row)
        if row.get('playlistStart') or row.get('playlistEnd'):
            if not (row.get('repeatSpeech') and row['text'].strip() or row.get('repeatAnimation') and row.get('animation')):
                raise DraftError('Select speech or animation to repeat on ' + key + '.')
        branches = row.get('branches', [])
        if not isinstance(branches, list) or branches and pose not in poses and not re.match(r'^(lace_(arrival|free|be_kade|wait)|branch)_', key):
            raise DraftError('Choose a valid parent action for each branch playlist.')
        total = 0
        for index, branch in enumerate(branches):
            if not isinstance(branch, dict) or not _num(branch.get('chance'), 0, 100) or not _int(branch.get('passes', 1), 0, 100):
                raise DraftError('Choose a branch chance and 0 to 100 playlist passes.')
            actions = branch.get('actions')
            if not isinstance(actions, list) or not actions:
                raise DraftError('Each branch needs at least one action.')
            for action in actions:
                if not isinstance(action, str) or not action.startswith('branch_') or action not in by_id or action in owned:
                    raise DraftError('Invalid or shared branch action on ' + key + '.')
                owned.add(action)
            start = branch.get('startAction', actions[0])
            end = branch.get('endAction', actions[-1])
            if start not in actions or end not in actions or actions.index(start) > actions.index(end):
                raise DraftError('Choose starting and ending actions in order within the chance playlist on ' + key + '.')
            sections[(key, index)] = [by_id[action] for action in actions]
            total += branch['chance']
        if total > 100 + 1e-9:
            raise DraftError('Branch chances on ' + key + ' must total 100% or less.')
    main_groups = {}
    parent_actions = {}
    for section, group in sections.items():
        main_rows = [row for row in group if any(field in row for field in ('mainPlaylist', 'mainPasses', 'mainContinueChance'))]
        for row in main_rows:
            key, passes = row.get('mainPlaylist'), row.get('mainPasses')
            if not isinstance(section, str) or not isinstance(key, str) or not re.fullmatch(r'main_[a-z0-9]{1,59}', key) or not _int(passes, 0, 100):
                raise DraftError('Choose a main playlist and 0 to 100 passes.')
            chance = row.get('mainContinueChance')
            if 'mainContinueChance' in row and (passes != 0 or not _num(chance, 0, 100)):
                raise DraftError('Choose a continuation chance from 0% to 100%.')
            if main_groups.setdefault(key, (section, passes, chance)) != (section, passes, chance):
                raise DraftError('Keep playlist members in one conversation section with matching passes.')
            parent_actions[row['id']] = key
        if isinstance(section, str):
            legacy = [row for row in group if 'mainPlaylist' not in row]
            marked = [row for row in legacy if row.get('repeatSpeech') and row['text'].strip() or row.get('repeatAnimation') and row.get('animation')]
            if marked:
                first_repeat = next((row for row in marked if row.get('playlistStart')), marked[0])
                last_repeat = next((row for row in marked if row.get('playlistEnd')), marked[-1])
                for row in legacy[legacy.index(first_repeat):legacy.index(last_repeat) + 1]:
                    parent_actions[row['id']] = ('legacy', section)
        first = [n for n, row in enumerate(group) if row.get('playlistStart')]
        last = [n for n, row in enumerate(group) if row.get('playlistEnd')]
        if len(first) > 1 or len(last) > 1 or first and last and first[0] > last[0]:
            raise DraftError('Check the first and last actions in the playlist.')
    for row in dialogue:
        if any(field in row for field in ('mainPlaylist', 'mainPasses', 'mainContinueChance')) and row['id'] not in parent_actions:
            raise DraftError('Choose a valid conversation for each main playlist.')
        for branch in row.get('branches', []):
            completion = branch.get('completion')
            if 'completion' in branch and completion not in ('reroll', 'replay', 'next', 'start', 'action'):
                raise DraftError('Choose a supported branch completion behavior.')
            if completion in ('start', 'action') and row['id'] not in parent_actions:
                raise DraftError('Choose a main playlist for this branch return.')
            if completion == 'action':
                target = branch.get('returnAction')
                if not isinstance(target, str) or parent_actions.get(target) != parent_actions[row['id']]:
                    raise DraftError('Choose a return action in the same main playlist.')
    reachable = set()
    pending = [key for key in by_id if not key.startswith('branch_')]
    while pending:
        key = pending.pop()
        if key not in reachable:
            reachable.add(key)
            for branch in by_id[key].get('branches', []):
                pending.extend(branch['actions'])
    if len(reachable) != len(by_id):
        raise DraftError('A branch playlist has no reachable parent.')


def start_trigger_ready(trigger, event, campaign, record):
    kind = trigger.get('kind', 'interval')
    save = campaign.get('save') or {}
    flags = (save.get('story') or {}).get('flags') or {}
    target = trigger.get('target')
    if kind in ('near', 'place', 'leave', 'pod-exit'):
        return (isinstance(event, dict) and event.get('kind') == kind
                and event.get('target') == target and isinstance(event.get('token'), str)
                and re.fullmatch('[a-f0-9-]{36}', event['token']) is not None
                and event['token'] not in record.get('recentStartEvents', []))
    if kind == 'flag':
        return flags.get(target) is True
    if kind in ('after-mission', 'game-time'):
        mission = ((save.get('universe') or {}).get('missions') or {}).get(target) or {}
        if mission.get('completed') is not True:
            return False
        if kind == 'game-time':
            stamp = flags.get('gc_' + target[:60])
            return type(stamp) is int and items.saved_minute(campaign) - stamp >= trigger['minutes']
        return True
    return kind == 'interval'


def validate_sound_cues(graph, rows):
    lists = [graph.get('soundCues', [])]
    for field in ('sectionSounds', 'playlistSounds'):
        values = graph.get(field, {})
        if not isinstance(values, dict):
            raise DraftError('Choose sounds for a valid section or playlist.')
        lists.extend(values.values())
    for owner in graph['nodes'] + rows + [branch for row in rows for branch in row.get('branches', [])]:
        lists.append(owner.get('soundCues', []))
    if any(not isinstance(cues, list) for cues in lists):
        raise DraftError('Choose a list of sound effects.')
    imported = set()
    if not any(lists):
        return imported
    library = set(json.loads((Path(__file__).parent / 'void-runner' / 'sound-library.json').read_text(encoding='utf-8')))
    for cues in lists:
        for cue in cues:
            src = cue.get('src') if isinstance(cue, dict) else None
            local = re.fullmatch(r'imported:([a-f0-9]{64})', src) if isinstance(src, str) else None
            if not local and (not isinstance(src, str) or src not in library):
                raise DraftError('Choose a sound effect from the packaged audio library or import a file.')
            if local:
                if cue.get('type') not in ('audio/ogg', 'audio/mpeg', 'audio/wav') or not _plain(cue.get('name'), 120):
                    raise DraftError('Import a supported audio file for the sound effect.')
                imported.add(local[1])
            if cue.get('when') not in ('start', 'end') or not _num(cue.get('offset'), 0, 3600) or not _num(cue.get('volume'), 0, 1) or not isinstance(cue.get('loop'), bool):
                raise DraftError('Check the sound effect timing and volume.')
            if cue['loop']:
                stop = cue.get('stop')
                if stop not in ('scope', 'encounter', 'seconds') or (cue['when'] == 'end' and stop != 'seconds'):
                    raise DraftError('Choose when the sound effect loop ends.')
                if stop == 'seconds' and (not _num(cue.get('seconds'), 0, 3600) or cue['seconds'] == 0):
                    raise DraftError('Enter a positive loop duration.')
    return imported


def validate_room_duo(graph):
    from void_runner_live_content import clip_problems
    seed = cast_seed('tea-duo')
    original = {r['id']: r for r in seed['dialogue']}
    settings, conditions = graph.get('settings'), graph.get('conditions')
    if (not isinstance(settings, dict) or not isinstance(conditions, dict) or
            type(graph.get('enabled')) is not bool or not _plain(graph.get('name'), 100) or
            not graph['name'].strip() or graph.get('cast') != seed['cast'] or graph.get('playtest') != seed['playtest']):
        raise DraftError('Keep the Tea Room hosts and room assigned.')
    if (not _num(conditions.get('chance'), 0, 100) or type(conditions.get('repeatable')) is not bool or
            not _int(conditions.get('cooldownSeconds'), 0, 31536000) or not _int(conditions.get('intervalSeconds'), 1, 86400) or
            not _num(conditions.get('radius'), 1, 30) or not _num(settings.get('entryRadius'),0,30) or not _num(settings.get('approachDistance'),1,3) or type(settings.get('ordered')) is not bool or not _num(settings.get('nearGuest'), 0.5, 10) or not _int(settings.get('rounds'), 1, 40)):
        raise DraftError('Check the Tea Room trigger distance, probability, cooldown and rounds.')
    defaults = seed['settings']
    for key in ('chat','invites'):
        chosen = settings.get(key)
        if not isinstance(chosen, list) or not chosen or any(x not in defaults[key] for x in chosen):
            raise DraftError('Select at least one valid '+key+' pool.')
    branches = settings.get('branches')
    if (not isinstance(branches, dict) or branches.keys() != defaults['branches'].keys() or
            any(v not in ('sit','dance','hands','relax') for v in branches.values()) or
            not all(_plain(settings.get(k), 80) for k in ('accept','decline')) or not settings['decline'].strip()):
        raise DraftError('Check the invitation labels and activities.')
    rows = graph.get('dialogue')
    if not isinstance(rows, list) or not 1 <= len(rows) <= 600:
        raise DraftError('Choose up to 600 Tea Room lines.')
    ids, pools = set(), set()
    gestures = {'wave','head-tilt','glance','nod','lean-in','lean-back','laugh','blow-kiss','reach-hand','hands-out','settle','recline','dance','look','shift','adjust','stretch'}
    valid_pools = {r['pool'] for r in seed['dialogue']}
    for row in rows:
        if not isinstance(row, dict):
            raise DraftError('Choose a valid Tea Room line.')
        who, pool, key = row.get('speaker'), row.get('pool'), row.get('id')
        if (who not in ('nomi','se7en') or not isinstance(pool, str) or pool not in valid_pools or
                not isinstance(key,str) or not re.fullmatch(who+'-[a-zA-Z]+-[0-9]{1,3}',key) or key in ids or
                not _plain(row.get('text'), 1000) or not row['text'].strip() or row.get('gesture','') not in gestures | {''}):
            raise DraftError('Check the speaker, pool, gesture and text of each Tea Room line.')
        clip = row.get('recording')
        if clip is not None:
            if clip_problems([clip]) or clip['who'] != who or clip['text'] != row['text']:
                raise DraftError('Replace the recording for '+key+'.')
        elif original.get(key, {}).get('text') != row['text']:
            raise DraftError('Attach a matching recording for '+key+'.')
        ids.add(key)
        pools.add((who, pool))
    if pools != {(r['speaker'],r['pool']) for r in seed['dialogue']}:
        raise DraftError('Keep a recorded line for each speaker in every conversation pool.')
    return set()


def upgrade_cherry(graph):
    if graph.get('id') != 'cherry-byte' or graph.get('nodes') != [] or 'cast' in graph:
        return graph
    seed = cast_seed('cherry-byte')
    return {**seed, **graph, 'conditions': {**seed['conditions'], **graph.get('conditions', {})},
            'playtest': {**seed['playtest'], **graph.get('playtest', {})}, 'nodes': seed['nodes']}


def validate(graph):
    if isinstance(graph, dict) and isinstance(graph.get('conditions'), dict) and not _int(graph['conditions'].get('betweenSeconds', 90), 0, 86400):
        raise DraftError('Use 0 to 86400 seconds between encounters.')
    if isinstance(graph, dict) and graph.get('id') == 'cherry-byte':
        graph = upgrade_cherry(graph)
        seed = cast_seed('cherry-byte')
        parents, muted = graph.get('parents'), graph.get('mutedLines')
        room = graph.get('apartment', {})
        if (not isinstance(room, dict) or any(type(room.get(k, True)) is not bool for k in ('enabled', 'expressions', 'gestures'))
                or not _int(room.get('seat', 0), 0, 1) or room.get('familiarity', 'everyone') not in ('everyone', 'new', 'returning')
                or any(not _num(room.get(k, 0), 0, maximum) for k, maximum in [('jealousy', 100), ('curiosity', 100), ('cooldown', 3600)])):
            raise DraftError('Check the apartment seat, familiarity and reaction settings.')
        conditions = graph.get('conditions')
        pools = json.loads((Path(__file__).parent / 'void-runner/cherry-dialogue.json').read_text(encoding='utf-8'))
        ids = {line['id'] for pool in pools for line in pool['lines']}
        if (type(graph.get('enabled')) is not bool or not _plain(graph.get('name'), 100) or not graph['name'].strip()
                or type(graph.get('independent', False)) is not bool
                or not isinstance(conditions, dict) or not _num(conditions.get('chance'), 0, 100)
                or not _num(conditions.get('radius'), 1, 200) or not _num(graph.get('approachSeconds'), 1, 90)
                or not isinstance(parents, list) or not parents or any(p not in seed['parents'] for p in parents)
                or not isinstance(muted, list) or any(not isinstance(i, str) or i not in ids for i in muted)
                or any(all(line['id'] in muted for line in pool['lines']) for pool in pools)):
            raise DraftError('Check the Cherry Byte trigger settings and keep a recorded line in each group.')
    if isinstance(graph, dict) and graph.get('id') == 'tea-duo' and len(json.dumps(graph).encode()) <= 245760:
        return validate_room_duo(graph)
    if not isinstance(graph, dict) or len(json.dumps(graph).encode()) > 65536:
        raise DraftError('Encounter exceeds the 64 KB limit.')
    if not identifier(graph.get('id')) or not _plain(graph.get('name'), 100) or not graph['name'].strip():
        raise DraftError('Choose an encounter ID and name.')
    if type(graph.get('enabled')) is not bool:
        raise DraftError('Choose whether the encounter is enabled.')
    conditions = graph.get('conditions', {})
    if not isinstance(conditions, dict) or not _num(conditions.get('chance'), 0, 100) or not _int(conditions.get('intervalSeconds'), 1, 86400):
        raise DraftError('Choose a probability from 0 to 100 and a positive interval in seconds.')
    if graph['id'] in CLUBS or 'club' in conditions:
        excluded = conditions.get('excludedEncounters', [])
        if (not isinstance(excluded, list) or len(excluded) > 16
                or not all(identifier(key) and key != graph['id'] for key in excluded)):
            raise DraftError('Choose up to 16 other encounter IDs to exclude.')
        if (graph['id'] not in CLUBS or conditions.get('club') != CLUBS[graph['id']][0]
                or not _int(conditions.get('dwellSeconds'), 0, 86400)
                or not _num(conditions.get('walkSpeed'), .6, 2.5)
                or not _num(conditions.get('stopDistance'), 1, 2.7)
                or type(conditions.get('blockNia')) is not bool
                or not isinstance(graph.get('cast'), list)
                or not any(a.get('id') == 'cherry-byte' and a.get('model') == 'npc-cherry-byte'
                           and not a.get('localAsset') for a in graph.get('cast', []) if isinstance(a, dict))):
            raise DraftError('Check the nightclub, resident Cherry Byte, dwell and movement settings.')
    if conditions.get('afterEncounter') or conditions.get('afterOutcome'):
        if (not identifier(conditions.get('afterEncounter')) or not identifier(conditions.get('afterOutcome'))
                or graph['id'] == conditions['afterEncounter']):
            raise DraftError('Choose another encounter ID and one of its ending IDs.')
    if not identifier(conditions.get('quarter')) or not _num(conditions.get('radius', 20), 1, 200):
        raise DraftError('Choose the quarter and activation distance.')
    trigger = conditions.get('startTrigger', {'kind': 'interval'})
    if not isinstance(trigger, dict) or trigger.get('kind') not in ('interval', 'near', 'place', 'leave', 'after-mission', 'game-time', 'flag', 'pod-exit'):
        raise DraftError('Choose a supported encounter start trigger.')
    kind = trigger['kind']
    if kind not in ('interval', 'pod-exit') and not (_plain(trigger.get('target'), 100) and trigger['target'].strip()):
        raise DraftError('Choose the place, mission or flag for the start trigger.')
    if 'alsoRandom' in trigger and type(trigger['alsoRandom']) is not bool:
        raise DraftError('Choose whether nearby percentage rolls also apply.')
    if kind == 'near' and not _num(trigger.get('distance'), 1, 30):
        raise DraftError('Choose a distance from 1 to 30 metres.')
    if kind == 'game-time' and not _int(trigger.get('minutes'), 1, 10080):
        raise DraftError('Choose 1 to 10080 in-game minutes after mission completion.')
    daily_limit = conditions.get('dailyLimit', 0)
    if daily_limit != 0.5 and not _int(daily_limit, 0, 1000):
        raise DraftError('Use 0.5 for every other game day or a whole number from 0 to 1000.')
    for field, limit in [('cooldownSeconds', 31536000), ('expiresSeconds', 31536000)]:
        if not _int(conditions.get(field, 0), 0, limit):
            raise DraftError('Check '+field+'.')
    for field in ('fromMinute','toMinute'):
        if not _int(conditions.get(field, 0), 0, 1439):
            raise DraftError('Choose the eligible time of day.')
    for field in ('requiredItems','requiredDoors','requiredNPCs','requiredFlags','blockedMissions'):
        values = conditions.get(field, [])
        if not isinstance(values,list) or len(values)>32 or not all(_plain(v,100) and v for v in values):
            raise DraftError('Check '+field+'.')
    for field in ('oncePerEntry', 'consumeOnApproach', 'guaranteedFirst'):
        if field in conditions and not isinstance(conditions[field], bool):
            raise DraftError('Check '+field+'.')
    start = graph.get('playtest')
    if not isinstance(start, dict) or not all(_num(start.get(k), -100000, 100000) for k in ('x', 'z')):
        raise DraftError('Set the playtest starting position.')
    if not _num(start.get('yaw',0),-100,100) or not _num(start.get('pitch',0),-1.5,1.5) or not _num(start.get('delaySeconds'),0,300):
        raise DraftError('Check the starting view and delay.')
    if 'cast' in graph:
        cast = graph['cast']
        valid_scene = start.get('scene') in ('sacramento', 'darknet-district', 'planet-low-quay') or (
            isinstance(start.get('scene'), str) and start['scene'] in items.inventory()['missionEditor'].get('coastalMaps', {}))
        if not valid_scene or not isinstance(cast, list):
            raise DraftError('Choose an encounter location and cast.')
        ids = set()
        from void_runner_live_content import _published_inventory
        models = _published_inventory(dict(enumerate(cast)), items.inventory())['madeCharacters']['models'] if cast else {}
        for actor in cast:
            if not isinstance(actor, dict) or not identifier(actor.get('id')) or actor['id'] in ids:
                raise DraftError('Give each cast member a unique NPC ID.')
            ids.add(actor['id'])
            if not _plain(actor.get('name'), 60) or not actor['name'].strip():
                raise DraftError('Enter each cast member’s name.')
            if actor.get('localAsset') or not identifier(actor.get('model')) or actor['model'] not in models:
                raise DraftError('Choose a registered game model for '+actor['id']+' before publishing.')
            if not all(_num(actor.get(k), -100000, 100000) for k in ('x','y','z')) or not _num(actor.get('yaw'), -100, 100) or not _num(actor.get('scale'), .1, 5):
                raise DraftError('Check placement and scale for '+actor['id']+'.')
            if not _plain(actor.get('idle', ''), 100):
                raise DraftError('Check the idle animation for '+actor['id']+'.')
        if start['scene'] == 'sacramento' and start.get('quarter') != conditions.get('quarter'):
            raise DraftError('Use the same street quarter for activation and playtest.')
    if graph.get('item') or graph.get('residence'):
        residence = graph.get('residence')
        if not isinstance(residence, dict) or not identifier(residence.get('character')):
            raise DraftError('Choose the resident who owns the apartment.')
        point = graph.get('dropPosition')
        if not isinstance(point, dict) or point.get('quarter') != 'oldtown' or not all(_num(point.get(k), -100000, 100000) for k in ('x', 'z')):
            raise DraftError('Choose a keycard drop position in Old Town.')
        if not _num(graph.get('pickupDistance'), .5, 5):
            raise DraftError('Pickup distance must be between 0.5 and 5 metres.')
        if not _num(graph.get('recoverySeconds', 8), 0, 300):
            raise DraftError('Choose a recovery delay between 0 and 300 seconds.')
        if not identifier(graph.get('item')):
            raise DraftError('Choose an Items & Vendors keycard.')
        placement = graph.get('placement')
        if not isinstance(placement, dict) or not all(_num(placement.get(k), -100, 100) for k in ('x','y','z','yaw')) or not _num(placement.get('scale'), .1, 5):
            raise DraftError('Check the apartment position, facing and scale.')
        if not identifier(placement.get('clip')) or not identifier(graph.get('roleplayClip')):
            raise DraftError('Choose an apartment and a roleplay animation.')
    if 'pickupNoticeSeconds' in graph and not _num(graph['pickupNoticeSeconds'], 1, 60):
        raise DraftError('Use 1 to 60 seconds for the pickup notification.')
    dialogue = graph.get('dialogue', [])
    if not isinstance(dialogue, list) or len(dialogue) > 200:
        raise DraftError('Use up to 200 dialogue lines.')
    saved = graph.get('savedActions', [])
    if not isinstance(saved, list) or any(not isinstance(group, list) or not group for group in saved):
        raise DraftError('Saved actions must be stored as action groups.')
    stored = [line for group in saved for line in group]
    if len(stored) > 100:
        raise DraftError('Use up to 100 saved actions.')
    labels = set()
    for line in dialogue + stored:
        if not isinstance(line, dict) or not isinstance(line.get('id'), str) or not re.fullmatch(r'[a-z][a-z0-9_]{0,63}', line['id']) or line['id'] in labels:
            raise DraftError('Each dialogue line needs a distinct ID.')
        labels.add(line['id'])
        if 'cast' in graph and line in dialogue and line.get('animation') and (not identifier(line.get('speaker')) or line['speaker'] not in ids):
            raise DraftError('Choose a cast member for animation '+line['id']+'.')
        if not identifier(line.get('speaker')) or not _plain(line.get('text'), 1000) or not _num(line.get('delay', 0), 0, 300):
            raise DraftError('Check the speaker, line and delay for '+line['id']+'.')
        if 'animationSpeed' in line and (not _num(line['animationSpeed'], 0, float('inf')) or line['animationSpeed'] == 0):
            raise DraftError('Enter a playback speed greater than 0 for '+line['id']+'.')
        for flag in ('repeatSpeech', 'repeatAnimation', 'playlistStart', 'playlistEnd'):
            if flag in line and not isinstance(line[flag], bool):
                raise DraftError('Choose on or off for dialogue repeats.')
        if 'recording' in line:
            from void_runner_live_content import clip_problems
            clip = line['recording']
            if clip_problems([clip]) or clip['who'] != line['speaker'] or clip['text'] != line['text']:
                raise DraftError('Attach a recording that matches '+line['id']+'.')
    for group in saved:
        remaining = {line['id'] for line in group[1:]}
        for line in group:
            branches = line.get('branches', [])
            if not isinstance(branches, list):
                raise DraftError('Check the saved chance playlists.')
            for branch in branches:
                actions = branch.get('actions') if isinstance(branch, dict) else None
                if not isinstance(actions, list) or not actions:
                    raise DraftError('Check the saved chance playlists.')
                for action in actions:
                    if not isinstance(action, str) or action not in remaining:
                        raise DraftError('Check the saved chance playlist actions.')
                    remaining.remove(action)
        if remaining:
            raise DraftError('Each saved branch action needs a parent.')
    nodes = graph.get('nodes')
    if not isinstance(nodes, list) or not all(isinstance(node, dict) for node in nodes):
        raise DraftError('An encounter needs valid nodes.')
    poses = {f"pose_{actor.replace('-', '_')}_{i}" for node in nodes if isinstance(node.get('gathering'), dict)
             if isinstance(node['gathering'].get('hosts'), dict) and isinstance(node['gathering'].get('positions'), list)
             for actor in node['gathering'].get('hosts', {}) for i, _ in enumerate(node['gathering'].get('positions', []))}
    validate_playlists(dialogue, graph.get('decisionAfter'), poses)
    nodes = graph.get('nodes')
    if not isinstance(nodes, list) or not 1 <= len(nodes) <= 128:
        raise DraftError('An encounter needs 1 to 128 nodes.')
    by_id = {}
    for node in nodes:
        if not isinstance(node, dict) or not identifier(node.get('id')) or node['id'] in by_id:
            raise DraftError('Each node needs a distinct ID.')
        if not isinstance(node.get('kind'), str) or node['kind'] not in KINDS or not _plain(node.get('name'), 100):
            raise DraftError('Choose a supported type and label for each node.')
        if node['kind'] == 'cast' and (not graph.get('cast') or node.get('speaker') and (not identifier(node['speaker']) or node['speaker'] not in ids)):
            raise DraftError('Choose a cast member for '+node['id']+'.')
        if node['kind'] == 'animation' and node.get('action') not in ('stumble', 'release', 'roleplay'):
            raise DraftError('Choose a supported animation action for '+node['name']+'.')
        if 'visit' in node:
            visit = node['visit']
            if node['kind'] != 'cast' or not isinstance(visit, dict) or not identifier(visit.get('door')):
                raise DraftError('Choose a registered residential entrance for the cast.')
            door = items.inventory()['apartments']['doors'].get(visit['door'], {})
            if (door.get('family') != 'city' or not _int(visit.get('slot'), 0, 9)
                    or not ((start.get('scene') == 'planet-low-quay' and door.get('quarter') == 'low-quay')
                            or (start.get('scene') == 'sacramento' and door.get('quarter') != 'low-quay'
                                and door.get('quarter') == start.get('quarter')))):
                raise DraftError('Choose a residential unit reachable from the encounter.')
        by_id[node['id']] = node
    if not identifier(graph.get('start')) or graph['start'] not in by_id:
        raise DraftError('Choose a starting node.')
    for node in nodes:
        edges = node.get('edges')
        if not isinstance(edges, list) or len(edges) > 32:
            raise DraftError('Check outgoing connections for ' + node['id'])
        if node['kind'] == 'end' and edges or node['kind'] != 'end' and not edges or node['kind'] not in ('choice', 'end') and len(edges) != 1:
            raise DraftError('Check outgoing connections for ' + node['id'])
        labels = set()
        for edge in edges:
            if not isinstance(edge, dict) or not identifier(edge.get('to')) or edge['to'] not in by_id:
                raise DraftError('A connection points to a missing node.')
            if node['kind'] == 'choice':
                label = edge.get('label')
                if not _plain(label, 100) or not label.strip() or label.strip() in labels:
                    raise DraftError('Give every choice a distinct label.')
                labels.add(label.strip())
    reached, visiting = set(), set()

    def visit(node):
        if node in visiting:
            raise DraftError('Remove the cycle at ' + node)
        if node in reached:
            return
        reached.add(node)
        visiting.add(node)
        for edge in by_id[node]['edges']:
            visit(edge['to'])
        visiting.remove(node)
    visit(graph['start'])
    if len(reached) != len(nodes):
        raise DraftError('Connect all nodes to the starting node.')
    return validate_sound_cues(graph, dialogue + stored)


def refs(db):
    return db.collection('vr_chance_encounters')

# Seed the same graphs used by the editor. A draft, publication or tombstone
# always wins over its shipped default.
STREETS = {g['id']: g for g in json.loads((Path(__file__).parent / 'void-runner' /
           'chance-encounter-streets.json').read_text(encoding='utf-8'))}
# Interior walls from low-quay-club.js, excluding the open street threshold.
CLUBS = {'cherry-on-top': ('east', 18.6, 35.4), 'cherry-after-dark': ('west', -49.4, -32.6)}
BUILTIN_CAST = (*CLUBS, 'street-tacos', 'street-meat', 'no-strings', 'tea-duo', 'cherry-byte', *STREETS)


def cast_seed(identity):
    if identity in STREETS:
        return deepcopy(STREETS[identity])
    if identity in BUILTIN_CAST:
        return json.loads((Path(__file__).parent / 'void-runner' /
                           ('chance-encounter-' + identity + '.json')).read_text(encoding='utf-8'))


def _store_publication(tx, ref, record):
    """Firestore cannot store arrays inside arrays. Keep scalar settings queryable."""
    def nested(value):
        if isinstance(value, list):
            return any(isinstance(item, list) or nested(item) for item in value)
        return isinstance(value, dict) and any(nested(item) for item in value.values())

    stored = dict(record)
    for key in ('draft', 'live'):
        if record.get(key):
            stored[key] = dict(record[key])
            for name, value in record[key].items():
                if nested(value):
                    stored.setdefault('jsonFieldsV1', {}).setdefault(key, []).append(name)
                    stored[key][name] = json.dumps(value, separators=(',', ':'))
    tx.set(ref, stored)


def _publication(snapshot):
    """Accept existing native maps and restore encoded graphs at the storage boundary."""
    record = snapshot.to_dict()
    if record:
        for key, fields in record.pop('jsonFieldsV1', {}).items():
            for name in fields:
                record[key][name] = json.loads(record[key][name])
        # Apply the old stock settings at read time only. Never republish a draft,
        # replace custom conditions, or change a revision on catalog reads.
        reviewed = {'street-tacos': 'tacoRulesReviewed', 'street-meat': 'meatRulesReviewed'}.get(record.get('id'))
        if reviewed and not record.get(reviewed):
            legacy = dict(chance=100, intervalSeconds=120, quarter='oldtown', radius=7, repeatable=False)
            live = record.get('live') or {}
            if live.get('conditions') == legacy:
                settings = cast_seed(record['id'])['conditions']
                record['live'] = dict(live, conditions=settings)
                if record.get('draft') == live and record.get('liveRevision') == record.get('revision'):
                    record['draft'] = deepcopy(record['live'])
    return record


def register_cast_seed(db, identity):
    """Reserve the built-in home on first activation, respecting all editor revisions."""
    from firebase_admin import firestore
    from void_runner_properties import update_encounter_homes
    ref = refs(db).document(identity)

    @firestore.transactional
    def register(tx):
        if ref.get(transaction=tx).exists:
            return
        graph = cast_seed(identity)
        if identity not in STREETS and identity not in CLUBS:
            update_encounter_homes(db, tx, 'void-runner', identity, graph)
        record = dict(id=identity, draft=graph, live=graph, revision=1, liveRevision=1)
        if identity == 'no-strings':
            record['repeatabilityMigrated'] = True
            record['soloActivityMigrated'] = True
        _store_publication(tx, ref, record)
    register(db.transaction())


def upgrade_no_strings_repeats(db):
    """Apply the release setting once, keeping other published and draft edits."""
    from firebase_admin import firestore
    ref = refs(db).document('no-strings')

    @firestore.transactional
    def upgrade(tx):
        record = _publication(ref.get(transaction=tx)) or {}
        if not record or record.get('repeatabilityMigrated'):
            return record
        revision = record.get('revision', 0)
        has_draft = record.get('liveRevision') != revision
        for key in ('live', 'draft'):
            if record.get(key):
                record[key]['conditions']['repeatable'] = True
        if record.get('live'):
            revision += 1
            record['liveRevision'] = revision
        record.update(repeatabilityMigrated=True, revision=revision + int(has_draft))
        _store_publication(tx, ref, record)
        return record
    return upgrade(db.transaction())


def upgrade_no_strings_linger(db):
    """Upgrade the shipped flirt branch to the solo activity, preserving independent editor changes."""
    from firebase_admin import firestore
    ref = refs(db).document('no-strings')
    seed = cast_seed('no-strings')
    linger = next(n for n in seed['nodes'] if n['id'] == 'linger')
    extra = [r for r in seed['dialogue'] if r['id'].startswith(('riva_position_intro_', 'riva_react_', 'riva_private_', 'riva_after_'))]

    @firestore.transactional
    def upgrade(tx):
        record = _publication(ref.get(transaction=tx)) or {}
        if not record or record.get('soloActivityMigrated'):
            return record
        revision = record.get('revision', 0)
        pending = revision != record.get('liveRevision')
        changed = set()
        for key in ('live', 'draft'):
            nodes = (record.get(key) or {}).get('nodes', [])
            by_id = {n['id']: n for n in nodes}
            banter = by_id.get('banter', {})
            old_linger = by_id.get('linger')
            prior_release = old_linger == dict(id='linger', name='Spend time with Riva', kind='choice', edges=[{'label': 'Head home', 'to': 'bye'}])
            if ((not old_linger or prior_release) and 'bye' in by_id and banter.get('kind') == 'cast'
                    and banter.get('edges') == [{'to': 'linger' if prior_release else 'bye'}]
                    and any(e['to'] == 'banter' for e in by_id.get('stay', {}).get('edges', []))):
                banter['edges'] = [{'to': 'linger'}]
                if prior_release:
                    nodes.remove(old_linger)
                nodes.insert(nodes.index(by_id['bye']), linger)
                dialogue = record[key]['dialogue']
                existing = {r['id'] for r in dialogue}
                dialogue.extend(r for r in extra if r['id'] not in existing)
                changed.add(key)
        if 'live' in changed:
            revision += 1
            record['liveRevision'] = revision
            record['revision'] = revision + int(pending)
        elif 'draft' in changed:
            record['revision'] = revision + 1
        record['soloActivityMigrated'] = True
        _store_publication(tx, ref, record)
        return record
    return upgrade(db.transaction())


def catalog(db, developer=False):
    entries = []
    known = set()
    for snapshot in refs(db).stream():
        record = _publication(snapshot)
        if record.get('id') == 'no-strings' and not record.get('repeatabilityMigrated'):
            record = upgrade_no_strings_repeats(db)
        if record.get('id') == 'no-strings' and not record.get('soloActivityMigrated'):
            record = upgrade_no_strings_linger(db)
        known.add(record.get('id'))
        for version in ('live', 'draft'):
            graph = record.get(version) or {}
            if graph.get('id') == 'cherry-byte':
                record[version] = upgrade_cherry(graph)
            if graph.get('id') == 'dropped-cardkey' and graph.get('name') == 'The Dropped Cardkey':
                record[version] = dict(graph, name='Pleasure Breach')
        if developer:
            entries.append(record)
        elif (record.get('live') or {}).get('enabled'):
            entries.append(record['live'])
    for identity in BUILTIN_CAST:
        if identity not in known:
            graph = cast_seed(identity)
            entries.append(dict(id=identity, revision=0, draft=graph, live=graph) if developer else graph)
    return {'encounters': entries}


def edit(db, user, body):
    from firebase_admin import firestore
    if not isinstance(body, dict) or not identifier(body.get('id')) or not _int(body.get('revision'), 0, 2**31-1):
        raise DraftError('Refresh the encounter and try again.')
    action = body.get('action')
    if action not in ('save', 'publish', 'unpublish', 'delete'):
        raise DraftError('Choose a supported encounter operation.')
    graph = body.get('graph')
    if action in ('save', 'publish'):
        if not isinstance(graph, dict) or graph.get('id') != body['id'] or len(json.dumps(graph).encode()) > (245760 if body['id']=='tea-duo' else 65536):
            raise DraftError('Choose a valid encounter draft.')
        if action == 'publish':
            if graph.get('previewOnly'):
                raise DraftError('This encounter is available for private playtests only.')
            effects = validate(graph)
            from void_runner_live_content import clips_missing
            from void_runner_live_content import clip_problems
            watchers = []
            for node in graph.get('nodes', []):
                spectator = (node.get('gathering') or {}).get('spectator')
                if spectator is None:
                    continue
                if not isinstance(spectator, dict) or not isinstance(spectator.get('playlists'), dict):
                    raise DraftError('Check the spectator playlists.')
                for speaker, pools in spectator['playlists'].items():
                    if not isinstance(pools, dict):
                        raise DraftError('Check the spectator categories.')
                    for key in ('flirt', 'comedy'):
                        rows = pools.get(key)
                        if not isinstance(rows, list):
                            raise DraftError('Check the spectator categories.')
                        for row in rows:
                            if not isinstance(row, dict) or row.get('speaker') != speaker or not isinstance(row.get('text'), str):
                                raise DraftError('Check the spectator line and speaker.')
                            if 'recording' in row:
                                clip = row['recording']
                                if clip_problems([clip]) or clip['who'] != speaker or clip['text'] != row['text']:
                                    raise DraftError('Attach a recording that matches the spectator line.')
                                watchers.append(row)
            hashes = {line['recording']['hash'] for line in graph.get('dialogue', []) + [row for group in graph.get('savedActions', []) for row in group] + watchers if 'recording' in line}
            if body['id'] == 'tea-duo' and hashes:
                from void_runner_live_content import clips_check
                ordered = sorted(hashes)
                for i in range(0, len(ordered), 200):
                    check = clips_check(db, {'hashes': ordered[i:i+200]})
                    if check['missing'] or check['missingPhonemes']:
                        raise DraftError('Finish uploading the recorded dialogue and its lip sync before publication.')
            elif hashes and clips_missing(db, sorted(hashes)):
                raise DraftError('Upload the dialogue recordings before publishing.')
            if effects and clips_missing(db, sorted(effects)):
                raise DraftError('Upload the imported sound effects before publishing.')
    ref = refs(db).document(body['id'])

    @firestore.transactional
    def write(tx):
        record = _publication(ref.get(transaction=tx)) or {}
        if record.get('revision', 0) != body['revision']:
            raise DraftError('Another editor changed this encounter. Reload before saving.', 409)
        # Built-in encounters are live in the catalog before their first stored revision.
        if not record and ((action == 'unpublish' and body['id'] in BUILTIN_CAST) or
                           (action == 'save' and body['id'] in ('tea-duo', 'cherry-byte', *CLUBS, *STREETS))):
            record = dict(id=body['id'], live=cast_seed(body['id']))
        revision = body['revision'] + 1
        next_live = graph if action == 'publish' else {}
        if action != 'save' and any(n.get('visit') for g in (record.get('live') or {}, next_live) for n in g.get('nodes', [])):
            from void_runner_properties import update_encounter_homes
            update_encounter_homes(db, tx, user, body['id'], graph if action == 'publish' else None)
        if action == 'delete':
            # Keep a revision tombstone so old drafts cannot recreate a deleted encounter.
            record = {'id': body['id'], 'revision': revision, 'deleted': True}
        elif action == 'unpublish':
            if not record.get('live'):
                raise DraftError('This encounter has no published version.', 409)
            record.setdefault('draft', record['live'])
            record.pop('live')
            record.pop('liveRevision', None)
            record.update(revision=revision, editor=user)
        else:
            record.update(id=body['id'], revision=revision, draft=graph, editor=user, deleted=False)
            if action == 'publish':
                record.update(live=graph, liveRevision=revision)
        if body['id'] == 'street-meat':
            record['meatRulesReviewed'] = True
        if body['id'] == 'street-tacos':
            record['tacoRulesReviewed'] = True
        if body['id'] == 'no-strings':
            record['repeatabilityMigrated'] = True
            if body['revision'] == 0 or action == 'delete':
                record['soloActivityMigrated'] = True
        _store_publication(tx, ref, record)
        return record
    return write(db.transaction())



# A transactional lease spans graphs and devices. Cast guests are part of
# their host. Keep graph-specific roll history separate from this document.
LEASE_SECONDS = 120
DEFAULT_GAP = 90


def schedule_ref(db, uid):
    return db.collection('vr_encounter_schedule').document(items._tag(uid))


def client_id(body):
    client = body.get('clientId', '')
    if not isinstance(client, str) or len(client) > 80:
        raise DraftError('Invalid encounter session.')
    return client


def blocked(slot, identity, client, now, token=None):
    if now < slot.get('until', 0):
        if slot.get('id') == identity and slot.get('run') == token and slot.get('client') == client:
            return None
        return dict(active=False, busy=True, next=min(now+15, slot['until']), reason='Another encounter is active.')
    if now < slot.get('next', 0):
        # Preserve the legacy invitation retry contract for old clients.
        if not client and identity == slot.get('last') == 'no-strings':
            return None
        return dict(active=False, busy=True, next=slot['next'], reason='Between encounters.')


def reserve(tx, ref, graph, token, client, now):
    gap = graph['conditions'].get('betweenSeconds', DEFAULT_GAP)
    tx.set(ref, dict(id=graph['id'], run=token, client=client, until=now+LEASE_SECONDS,
                     gap=gap, next=now+LEASE_SECONDS+gap))


def release(tx, ref, slot, now):
    tx.set(ref, dict(last=slot['id'], next=now+slot['gap']))


def schedule(db, uid, body):
    from firebase_admin import firestore
    if not isinstance(body, dict) or not identifier(body.get('id')) or body.get('action') not in ('renew','release','tea'):
        raise DraftError('Invalid encounter schedule request.')
    identity, action, client = body['id'], body['action'], client_id(body)
    ref = schedule_ref(db, uid)

    @firestore.transactional
    def update(tx):
        now = int(time.time())
        slot = ref.get(transaction=tx).to_dict() or {}
        if action == 'tea':
            if identity != 'tea-duo' or not client:
                raise DraftError('Invalid Tea Room visit.')
            busy = blocked(slot, identity, client, now)
            if busy:
                return busy
            publication = _publication(refs(db).document(identity).get(transaction=tx))
            graph = publication.get('live') if publication is not None else cast_seed(identity)
            if not graph or not graph.get('enabled'):
                return dict(active=False)
            token = secrets.token_hex(16)
            reserve(tx, ref, graph, token, client, now)
            return dict(active=True, run=token)
        if (not slot.get('run') or slot['run'] != body.get('run') or slot['id'] != identity
                or slot['client'] != client or now >= slot['until']):
            return dict(active=False)
        if action == 'release':
            release(tx, ref, slot, now)
            return dict(active=False, next=now+slot['gap'])
        slot.update(until=now+LEASE_SECONDS, next=now+LEASE_SECONDS+slot['gap'])
        tx.set(ref, slot)
        return dict(active=True)
    return update(db.transaction())


def outcome(db, uid, body):
    from firebase_admin import firestore
    if not isinstance(body, dict) or not identifier(body.get('id')) or not identifier(body.get('outcome')):
        raise DraftError('Choose a valid encounter outcome.')
    ref = db.collection('vr_encounter_runs').document(items._tag(uid+'/'+body['id']))

    @firestore.transactional
    def finish(tx):
        record = ref.get(transaction=tx).to_dict() or {}
        if not record.get('run') or record['run'] != body.get('run'):
            raise DraftError('This encounter is unavailable.', 409)
        lock = schedule_ref(db, uid)
        slot = lock.get(transaction=tx).to_dict() or {}
        owns = slot.get('run') == record['run'] and slot.get('id') == body['id']
        if owns and (slot['client'] != client_id(body) or int(time.time()) >= slot['until']):
            raise DraftError('Encounter is active in another session.', 409)
        if not owns and record.get('scheduled') and not record.get('finished'):
            raise DraftError('Encounter session has ended.', 409)
        if body.get('declinedAt') == 'answer' and body['id'] == 'no-strings':
            graph = (_publication(refs(db).document(body['id']).get(transaction=tx)) or {}).get('live') or {}
            ending = body['outcome']
            valid = any(n['id'] == 'answer' and n['kind'] == 'choice' and
                        any(e['to'] == ending for e in n['edges']) for n in graph.get('nodes', []))
            if not valid or not any(n['kind'] == 'end' and n['id'] == ending for n in graph.get('nodes', [])):
                raise DraftError('Choose the invitation decline ending.')
            if record.get('declineRun'):
                return {'retryPending': bool(record.get('retryPending')), 'duplicate': True}
            record.update(declineRun=record['run'], retryPending=True, outcome=ending, finished=True, stage='finished')
            if owns:
                release(tx, lock, slot, int(time.time()))
            tx.set(ref, record)
            return {'retryPending': True, 'duplicate': False}
        if record.get('finished') and record.get('outcome') == body['outcome']:
            return {'duplicate':True}
        if record.get('finished'):
            raise DraftError('This encounter already ended.', 409)
        graph = (_publication(refs(db).document(body['id']).get(transaction=tx)) or {}).get('live') or {}
        if not any(node['id'] == body['outcome'] and node['kind'] == 'end' for node in graph.get('nodes', [])):
            raise DraftError('Choose an ending from this encounter.')
        if graph.get('item') and record.get('stage') != 'collected':
            raise DraftError('Collect the residential key first.', 409)
        if owns and not (slot['client'] and graph['conditions'].get('consumeOnApproach')):
            release(tx, lock, slot, int(time.time()))
        record.update(outcome=body['outcome'],finished=True,stage='finished')
        tx.set(ref,record)
        return {'duplicate':False}
    return finish(db.transaction())


def retire_expired(db, tx, uid, ref, record, *, inspect_only=False):
    if record.get('stage') != 'collected':
        return False
    bag = items._clean_player(items._player_ref(db, uid).get(transaction=tx).to_dict())
    deadline = record.get('connectedUntil')
    if deadline is None:
        card_id = record['drop']['id']
        card = bag['cards'].get(card_id)
        if not card:
            dropped = db.collection('vr_keycard_drops').document(card_id).get(transaction=tx).to_dict() or {}
            card = dropped.get('card') or {}
        deadline = card.get('connectedUntil')
    if deadline is None or bag.get('connectedClock', {}).get('total', 0) < deadline:
        return False
    if not inspect_only:
        tx.set(ref, dict(record, finished=True, stage='finished', outcome='expired'))
    return True


def resume(db, uid, identity, client=''):
    from firebase_admin import firestore
    if not identifier(identity):
        raise DraftError('Choose an encounter.')
    ref = db.collection('vr_encounter_runs').document(items._tag(uid+'/'+identity))
    @firestore.transactional
    def current(tx):
        record = ref.get(transaction=tx).to_dict() or {}
        if retire_expired(db, tx, uid, ref, record):
            return dict(record, stage='finished', outcome='expired')
        if record.get('stage') == 'collected' and record.get('drop'):
            lock = schedule_ref(db, uid)
            slot = lock.get(transaction=tx).to_dict() or {}
            now = int(time.time())
            if blocked(slot, identity, client, now, record.get('run')):
                return {}
            graph = (_publication(refs(db).document(identity).get(transaction=tx)) or {}).get('live')
            if not graph or not graph.get('enabled'):
                return {}
            reserve(tx, lock, graph, record['run'], client, now)
        return record
    record = current(db.transaction())
    if record.get('outcome') == 'expired':
        return {'active': False, 'expired': True, 'run': record['run']}
    if record.get('stage') != 'collected' or not record.get('drop'):
        return {'active': False}
    player = items.timed_inventory(db, uid, None)
    card = player['cards'].get(record['drop']['id'])
    if not card:
        return {'active': False}
    items.resolve_residential_cards(db, [card])
    target = next((door for door in card['doors'] if door.startswith('residence/')), None)
    if not target or not items.card_allows(card, uid, target, time.time(), player.get('connectedClock', {}).get('total', 0)):
        return {'active': False}
    return {'active': True, 'run': record['run'], 'target': target}


def opportunity(db, uid, body, *, inspect_only=False, admin_session=False):
    """Roll once per eligible interval. Retries return the same active encounter."""
    from firebase_admin import firestore
    if not isinstance(body, dict) or not identifier(body.get('id')):
        raise DraftError('Choose an encounter.')
    identity = body['id']
    if identity == 'tea-duo':
        return {'rolled': False, 'reason': 'The two residents coordinate this encounter inside the sleeping room.'}
    position = body.get('position') or {}
    if not isinstance(position, dict) or not all(_num(position.get(k), -100000, 100000) for k in ('x', 'z')):
        raise DraftError('Street position is required.')
    sandbox = body.get('adminSession') if admin_session else None
    if admin_session:
        if not isinstance(sandbox, dict) or len(json.dumps(sandbox)) > 65536:
            raise DraftError('Invalid admin session.')
        history = sandbox.get('history', {})
        flags, missions = sandbox.get('flags', {}), sandbox.get('missions', {})
        if (not all(isinstance(x, dict) for x in (history, flags, missions))
                or not all(_int(history.get(k, 0), 0, 2**53-1) for k in ('next', 'count', 'day'))
                or not all(isinstance(m, dict) for m in missions.values())
                or not isinstance(history.get('recentStartEvents', []), list)):
            raise DraftError('Invalid admin encounter history or campaign.')
    if not (inspect_only or admin_session) and identity in BUILTIN_CAST and not refs(db).document(identity).get().exists:
        register_cast_seed(db, identity)
    ref = db.collection('vr_encounter_runs').document(items._tag(uid+'/'+identity))
    roll = None

    @firestore.transactional
    def activate(tx):
        nonlocal roll
        now = int(time.time())
        publication = _publication(refs(db).document(identity).get(transaction=tx)) or {}
        definition = publication.get('live') or {}
        if (inspect_only or admin_session) and not publication and identity in BUILTIN_CAST:
            definition = cast_seed(identity)
        if not definition.get('enabled'):
            return {'active': False, 'reason': 'Encounter is unpublished or disabled.'}
        hosted = False
        if identity == 'cherry-byte':
            definition = upgrade_cherry(definition)
            parent = body.get('parent')
            if parent is not None:
                if parent not in definition['parents'] or not isinstance(body.get('parentRun'), str):
                    return {'active': False, 'reason': 'Choose an eligible group walk.'}
                if not admin_session:
                    host = db.collection('vr_encounter_runs').document(items._tag(uid+'/'+parent)).get(transaction=tx).to_dict() or {}
                    if host.get('run') != body['parentRun'] or host.get('stage') != 'activated':
                        return {'active': False, 'reason': 'The host encounter is no longer active.'}
                hosted = True
            elif not definition.get('independent'):
                return {'active': False, 'reason': 'Cherry rolls once during an eligible Low Quay group walk.'}
        cond = definition['conditions']
        origin = definition['playtest']
        expected_scene = origin.get('scene', 'sacramento') if 'cast' in definition else 'sacramento'
        if position.get('scene', 'sacramento') != expected_scene:
            return {'active': False, 'reason': 'Outside the published scene.'}
        if expected_scene == 'sacramento' and (position.get('quarter') != cond['quarter'] or position.get('area') != 'street'):
            return {'active': False, 'reason': 'Outside the published street quarter.'}
        if expected_scene == 'darknet-district' and position.get('area') != 'interior':
            return {'active': False, 'reason': 'Outside the District interior.'}
        if not hosted and sum((position[k]-origin[k])**2 for k in ('x','z')) > cond.get('radius', 20)**2:
            return {'active': False, 'reason': 'Outside the activation radius.'}
        record = dict(history) if admin_session else ref.get(transaction=tx).to_dict() or {}
        if not admin_session and retire_expired(db, tx, uid, ref, record, inspect_only=inspect_only):
            return {'active': False, 'reason': 'Previous encounter keycard expired.'}
        campaign = ({'save': {'story': {'flags': sandbox.get('flags', {})}, 'universe': {'missions': sandbox.get('missions', {})}}}
                    if admin_session else db.collection('vr_players').document(items._tag(uid)).get(transaction=tx).to_dict() or {})
        if identity in CLUBS:
            _, left, right = CLUBS[identity]
            if not (left < position['x'] < right and 362.6 < position['z'] < 387.4):
                return dict(active=False, reason='Outside the nightclub.')
            nia = (campaign.get('save') or {}).get('universe', {}).get('missions', {}).get('m014-two-deliveries') or {}
            if cond.get('blockNia') and nia.get('acquired') and not nia.get('completed') and not (nia.get('objectives') or {}).get('nia'):
                return dict(active=False, reason='Visit Nia first.')
            visit = body.get('clubVisit')
            if (not isinstance(visit, dict) or not isinstance(visit.get('id'), str) or not 1 <= len(visit['id']) <= 64
                    or not _num(visit.get('seconds'), cond['dwellSeconds'], 1e9)):
                return dict(active=False, reason='Waiting for continuous time inside the nightclub.')
            if cond.get('oncePerEntry') and record.get('clubVisit') == visit['id']:
                return dict(active=False, reason='Already rolled on this visit.')
        if cond.get('blockedMissions'):
            missions = (campaign.get('save') or {}).get('universe', {}).get('missions', {})
            if any(missions.get(key, {}).get('acquired') and not missions[key].get('completed') for key in cond['blockedMissions']):
                return {'active': False, 'reason': 'A blocking mission is active.'}
        client = client_id(body)
        lock = schedule_ref(db, uid)
        slot = {} if admin_session else lock.get(transaction=tx).to_dict() or {}
        if hosted:
            if slot and (slot.get('run') != body['parentRun'] or slot.get('client') != client or slot.get('until',0) <= now):
                return dict(active=False, reason='The host walk has ended.')
        else:
            busy = blocked(slot, identity, client, now, record.get('run'))
            if busy:
                return busy
        if identity not in CLUBS and record.get('stage') in ('activated', 'dropped', 'collected'):
            if inspect_only:
                return {'active':True, 'reason':'An existing run can resume.', 'stage':record['stage']}
            if not hosted and not admin_session:
                reserve(tx, lock, definition, record['run'], client, now)
            return {'active':True, 'run':record.get('run'), 'stage':record['stage']}
        if identity in CLUBS:
            for key in cond.get('excludedEncounters', []):
                if admin_session:
                    completed = sandbox.get('completed')
                    excluded = isinstance(completed, list) and key in completed
                else:
                    previous = db.collection('vr_encounter_runs').document(items._tag(uid+'/'+key)).get(transaction=tx)
                    excluded = (previous.to_dict() or {}).get('finished')
                if excluded:
                    return dict(active=False, reason='Excluded by completed encounter: ' + key)
        prior = cond.get('afterEncounter')
        if prior:
            if admin_session:
                previous = sandbox.get('previous')
            else:
                previous = db.collection('vr_encounter_runs').document(items._tag(uid+'/'+prior)).get(transaction=tx).to_dict()
            if not isinstance(previous, dict) or not previous.get('finished') or previous.get('outcome') != cond.get('afterOutcome'):
                return dict(active=False, reason='Requires a different previous encounter ending.')
        retry = identity == 'no-strings' and record.get('retryPending') is True
        if record.get('finished') and not cond.get('repeatable') and not retry:
            scope = 'in this Play As Admin session' if admin_session else 'on this account'
            return {'active':False, 'reason':f'Already completed {scope}. Repeat visits are disabled.'}
        if now < record.get('next', 0):
            return {'active':False, 'next':record['next'], 'reason':'Waiting for the saved interval or cooldown.'}
        trigger = cond.get('startTrigger', {})
        event = body.get('startEvent')
        if not (trigger.get('alsoRandom') is True and event is None) and not start_trigger_ready(trigger, event, campaign, record):
            return {'active': False, 'reason':'The configured start trigger has not been met.'}
        minute = items.saved_minute(campaign)
        day, tod = divmod(minute,1440)
        after,before = cond.get('fromMinute',0),cond.get('toMinute',0)
        if after != before and not (after<=tod<before if after<before else tod>=after or tod<before):
            return {'active':False, 'reason':'Outside the allowed game-time window.'}
        flags = (campaign.get('save') or {}).get('story',{}).get('flags',{})
        if any(not flags.get(k) for k in cond.get('requiredFlags',[])):
            return {'active':False, 'reason':'A required story flag is missing.'}
        if cond.get('requiredItems') or cond.get('requiredDoors'):
            bag=items._clean_player(items._player_ref(db,uid).get(transaction=tx).to_dict())
            if any(not bag['owned'].get(k) for k in cond.get('requiredItems',[])):
                return {'active':False, 'reason':'A required item is missing.'}
            if any(not any(items.card_allows(c,uid,d,now,bag.get('connectedClock',{}).get('total',0)) for c in bag['cards'].values()) for d in cond.get('requiredDoors',[])):
                return {'active':False, 'reason':'A required door permission is missing.'}
        if cond.get('requiredNPCs'):
            import void_runner_live_content as world
            version=(world._state_ref(db).get(transaction=tx).to_dict() or {}).get('live')
            content=(world._version_ref(db,version).get(transaction=tx).to_dict() or {}).get('content',{}) if version else {}
            known=set(content.get('characters',{})) | set(items.inventory()['missionEditor']['givers'])
            if any(n not in known for n in cond['requiredNPCs']):
                return {'active':False, 'reason':'A required NPC is unavailable.'}
        count=record.get('count',0) if record.get('day')==day else 0
        daily_limit = cond.get('dailyLimit', 0)
        last_day = record.get('day')
        if daily_limit == 0.5:
            if last_day is not None and day < last_day + 2:
                return {'active':False, 'reason':'The every-other-game-day limit applies.'}
        elif daily_limit and count >= daily_limit:
            return {'active':False, 'reason':'The daily encounter limit has been reached.'}
        # A missed roll has no run ID. A completed legacy visit may lack one.
        introductory = identity == 'no-strings' or (identity in ('street-tacos', 'street-meat') and
                       cond.get('guaranteedFirst') and not record.get('finished'))
        chance = 100 if introductory and not record.get('run') else cond['chance']
        if inspect_only:
            return {'active':False, 'eligible':True, 'reason':'Eligible for a percentage roll.', 'chance':chance}
        if identity in CLUBS:
            record['clubVisit'] = visit['id']
            if record.get('stage') == 'activated':
                record['stage'] = 'interrupted'
        record['next'] = now + cond['intervalSeconds']
        event_trigger = event is not None and trigger.get('kind') in ('near', 'place', 'leave', 'pod-exit')
        if event_trigger:
            record['recentStartEvents'] = [*record.get('recentStartEvents', [])[-31:], event['token']]
        if retry:
            record['retryPending'] = False
        if roll is None:  # Reuse the draw on Firestore transaction retries.
            roll = secrets.randbelow(1000000) / 10000
        active = roll < chance
        if active:
            record.pop('drop',None)
            if identity == 'no-strings' and cond.get('repeatable') and not retry:
                record.pop('declineRun', None)
            record.update(stage='activated', run=secrets.token_hex(16), started=now, finished=False,
                          day=day,count=count+1,next=now+max(cond['intervalSeconds'],cond.get('cooldownSeconds',0)))
        if not admin_session:
            if active:
                record['scheduled'] = not hosted
                if not hosted:
                    reserve(tx, lock, definition, record['run'], client, now)
            tx.set(ref, record)
        return {'active':active, 'rolled':True, 'next':record['next'], **({'history':record} if admin_session else {}),
                **({'run':record['run'],'stage':'activated'} if active else {})}
    return activate(db.transaction())


def residential_drop(db, uid, body):
    """Issue a bound, single physical card for this player's authorized crossing."""
    from firebase_admin import firestore
    import void_runner_live_content as world
    if not isinstance(body, dict) or not identifier(body.get('id')) or not isinstance(body.get('run'), str):
        raise DraftError('Select an active encounter.')
    identity = body['id']
    ref = db.collection('vr_encounter_runs').document(items._tag(uid+'/'+identity))
    now = int(time.time())

    @firestore.transactional
    def write(tx):
        record = ref.get(transaction=tx).to_dict() or {}
        if record.get('run') != body['run'] or record.get('stage') not in ('activated', 'dropped'):
            raise DraftError('This encounter has no available drop.', 409)
        if record.get('drop'):
            return record['drop']
        graph = (_publication(refs(db).document(identity).get(transaction=tx)) or {}).get('live') or {}
        if record.get('scheduled'):
            slot = schedule_ref(db, uid).get(transaction=tx).to_dict() or {}
            if slot.get('run') != record.get('run') or slot.get('client') != client_id(body) or slot.get('until', 0) <= now:
                raise DraftError('Resume this encounter before issuing its card.', 409)
        if not graph.get('enabled') or not graph.get('item') or not graph.get('residence'):
            raise DraftError('This encounter does not have a residential key.', 409)
        if now < record['started'] + 5:
            raise DraftError('The crossing has not happened yet.', 409)
        version = (world._state_ref(db).get(transaction=tx).to_dict() or {}).get('live')
        bundle = (world._version_ref(db, version).get(transaction=tx).to_dict() or {}).get('content', {}) if version else {}
        resident = graph['residence']['character']
        home = bundle.get('characters', {}).get(resident, {}).get('residence') or {}
        door, slot = home.get('door'), home.get('slot')
        if not door or type(slot) is not int or not items.valid_card_door(f'residence/{door}/{slot}'):
            raise DraftError('Assign Kade an apartment in the location registry first.', 409)
        if (home.get('apartmentAccess') or {}).get('mode') != 'locked':
            raise DraftError('Set the apartment door to locked before issuing its encounter key.', 409)
        address = items.inventory()['apartments']['doors'][door]
        unit_number = (1 if address['family'] == 'container' else 101) + slot
        catalog_version = (items._state_ref(db).get(transaction=tx).to_dict() or {}).get('live')
        content = (items._version_ref(db, catalog_version).get(transaction=tx).to_dict() or {}).get('content', {}) if catalog_version else {}
        item = next((it for it in content.get('items', []) if it['id'] == graph.get('item') and it['kind'] == 'keycard' and it['status']=='published'), None)
        if not item:
            raise DraftError('Publish the residential keycard in Items & Vendors first.', 409)
        rules = item['keycard']
        if rules.get('expiryClock') != 'connected' or rules['bearer'] or rules['transferable'] or not rules['pickup']:
            raise DraftError('The encounter requires a bound, pickable connected-time card.', 409)
        key = items._tag('encounter/'+uid+'/'+record['run'])
        card = items.issue_card(item, uid, key, now)
        card.update(doors=[door,f'residence/{door}/{slot}'], residenceOwner=resident)
        point = graph['dropPosition']
        drop = {'door':door,'position':point,'range':graph['pickupDistance'],'card':card,'runRef':items._tag(uid+'/'+identity)}
        result = {'id':key,'door':door,'slot':slot,'streetNumber':address['number'],'apartmentNumber':unit_number,
                  'name':item['name'],'description':item.get('description',''),'model':item.get('model'),'position':point,'range':drop['range']}
        tx.create(db.collection('vr_keycard_drops').document(key), drop)
        record.update(stage='dropped',drop=result)
        tx.set(ref,record)
        return result
    return write(db.transaction())
