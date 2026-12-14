# Atlas regions in UV (u0, v0, u1, v1), v up, on an 8 x 8 grid of 256 px cells. build_station_kit.py maps faces into these by name.
G = 1 / 8
TRIM_REGIONS = {
    'hazard': (0, 7 * G, 4 * G, 1), 'vent': (4 * G, 6 * G, 6 * G, 1), 'grate': (6 * G, 6 * G, 1, 1),
    'screen_a': (0, 5 * G, 2 * G, 7 * G), 'screen_b': (2 * G, 5 * G, 4 * G, 7 * G),
    'win_a': (4 * G, 5 * G, 5 * G, 6 * G), 'win_b': (5 * G, 5 * G, 6 * G, 6 * G), 'win_c': (6 * G, 5 * G, 7 * G, 6 * G), 'win_dark': (7 * G, 5 * G, 1, 6 * G),
    'solar': (0, 3 * G, 2 * G, 5 * G), 'cable': (2 * G, 4 * G, 6 * G, 5 * G),
    'label_a': (6 * G, 4 * G, 7 * G, 5 * G), 'label_b': (7 * G, 4 * G, 1, 5 * G), 'label_c': (6 * G, 3 * G, 7 * G, 4 * G), 'label_d': (7 * G, 3 * G, 1, 4 * G),
    'light_warm': (2 * G, 3 * G, 4 * G, 4 * G), 'light_cool': (4 * G, 3 * G, 6 * G, 4 * G),
    'led_red': (0, 2 * G, 1 * G, 3 * G), 'led_green': (1 * G, 2 * G, 2 * G, 3 * G), 'led_amber': (2 * G, 2 * G, 3 * G, 3 * G), 'led_white': (3 * G, 2 * G, 4 * G, 3 * G),
    'chevron': (4 * G, 2 * G, 1, 3 * G),
    'rubber': (0, 1 * G, 1 * G, 2 * G), 'keypad': (1 * G, 1 * G, 2 * G, 2 * G), 'stripe': (2 * G, 1 * G, 6 * G, 2 * G), 'fins': (6 * G, 1 * G, 1, 2 * G),
    'marking': (0, 0, 4 * G, 1 * G), 'bay_no': (4 * G, 0, 6 * G, 1 * G), 'tread': (6 * G, 0, 1, 1 * G),
}
