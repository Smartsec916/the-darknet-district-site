"""How the game API reports a request that goes wrong (site audit, 9 Dec 2026).

Every failure used to come back as 503 "temporarily unavailable", which the game treats as an outage and retries.
A request the server refuses keeps its own status, a dependency that cannot be reached is 503, and a fault in the
service itself is 500."""
import os
import unittest
from unittest.mock import patch

from werkzeug.exceptions import BadRequest, RequestEntityTooLarge

import void_runner_api as vr
from server import app

ORIGIN = 'https://thedarknetdistrict.com'


class Upstream(Exception):
    def __init__(self, code):
        super().__init__('upstream')
        self.code = code


class ServiceErrorTests(unittest.TestCase):
    def call(self, error):
        with patch.object(vr, 'services', side_effect=error), patch.dict(os.environ, {'VOID_ACCOUNTS_ENABLED': 'true'}):
            return app.test_client().get('/api/void-runner/account', headers={'Origin': ORIGIN})

    def test_a_refused_request_keeps_its_own_status(self):
        for error, status in [(RequestEntityTooLarge(), 413), (BadRequest('That body is not JSON.'), 400)]:
            response = self.call(error)
            self.assertEqual(response.status_code, status)
            self.assertTrue(response.json['error'])
            self.assertEqual(response.headers['Access-Control-Allow-Origin'], ORIGIN)
        self.assertEqual(self.call(BadRequest('That body is not JSON.')).json['error'], 'That body is not JSON.')

    def test_an_unreachable_dependency_is_an_outage(self):
        for error in [ConnectionError('database unreachable'), TimeoutError(), Upstream(503), Upstream(504), Upstream(429), Upstream('UNAVAILABLE'), Upstream('DEADLINE_EXCEEDED')]:
            with self.assertLogs(app.logger, 'ERROR'):
                response = self.call(error)
            self.assertEqual(response.status_code, 503, repr(error))
            self.assertIn('temporarily unavailable', response.json['error'])

    def test_a_fault_in_the_service_is_not_called_an_outage(self):
        for error in [KeyError('revision'), TypeError('bad operand'), Upstream(404), Upstream('NOT_FOUND')]:
            with self.assertLogs(app.logger, 'ERROR'):
                response = self.call(error)
            self.assertEqual(response.status_code, 500, repr(error))
            self.assertNotIn('temporarily unavailable', response.json['error'])
            self.assertNotIn('revision', response.json['error'])
            self.assertEqual(response.headers['Access-Control-Allow-Origin'], ORIGIN)

    def test_deliberate_api_errors_are_unchanged(self):
        response = self.call(vr.ApiError('Cloud saves and purchases are opening soon. Local play is available.', 503))
        self.assertEqual(response.status_code, 503)
        self.assertEqual(response.json['error'], 'Cloud saves and purchases are opening soon. Local play is available.')


if __name__ == '__main__':
    unittest.main()
