"""Run with python3 tests/garage.py (Playwright and Chromium required)."""
import shutil
import threading
import unittest
from datetime import datetime, timezone
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


class Garage(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        root = Path(__file__).resolve().parents[1]
        cls.server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=root))
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()
        cls.url = f'http://127.0.0.1:{cls.server.server_port}/'
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch(executable_path=shutil.which('chromium'))

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.pw.stop()
        cls.server.shutdown()
        cls.server.server_close()

    def setUp(self):
        self.errors = []
        page = self.page = self.browser.new_page(reduced_motion='reduce', timezone_id='America/New_York')
        page.set_default_timeout(15000)
        page.on('pageerror', lambda error: self.errors.append(str(error)))
        page.route('**/*', lambda r: r.continue_() if r.request.url.startswith(self.url) else r.abort())
        page.add_init_script("if(location.hostname==='127.0.0.1')localStorage.setItem('lehocky_opening',new Date().toDateString())")

    def tearDown(self):
        self.page.close()
        self.assertEqual(self.errors, [])

    def open_day(self, day):
        self.page.clock.set_fixed_time(datetime(2027, 1, day, 14, tzinfo=timezone.utc))
        self.page.goto(self.url+'garage.html')

    def test_schedule(self):
        p = self.page
        for d, minutes in enumerate([20,25,20,10,0,30,0], 4):
            self.open_day(d)
            self.assertEqual(p.evaluate('state.week'), 0)
            self.assertEqual(p.locator('.active-d .dt').inner_text(), str(d))
            self.assertFalse(p.locator('.log-btn,.swap-btn,.z2-tally').count())
            if minutes:
                self.assertEqual(p.evaluate('timerSecs'), minutes*60)
                self.assertTrue(p.locator('.guide-start').count())
            else:
                self.assertTrue(p.locator('.rest-screen').count())
                self.assertFalse(p.locator('.ex-row').count())
        p.evaluate('selectWeek(8)')
        self.open_day(11)
        self.assertEqual(p.evaluate('[state.week,state.day]'), [1,'Mon'])
        self.assertEqual(p.locator('.ex-list .ex-badge').all_text_contents(),
                         ['8–10 min','2×6','2×8','2×8','1×10','2×5/side'])

    def close_sheet(self):
        self.page.locator('.sheet-x').click()
        # tv.js closes a sheet's browser history entry asynchronously.
        self.page.wait_for_function("!history.state || !history.state.gym")

    def test_guide_history_and_timer(self):
        p = self.page
        p.set_viewport_size({'width':375,'height':812})
        self.open_day(4)
        p.evaluate('timerSecs=733')
        p.locator('[data-key="m-knee"] .move-how').click()
        p.locator('.hold').click()
        p.clock.set_fixed_time(datetime(2027,1,4,14,0,21,tzinfo=timezone.utc))
        p.wait_for_function("document.querySelector('.move-side').textContent==='Right side'")
        p.locator('.hold').click()
        p.locator('.hold').click()
        self.assertEqual(p.locator('.hold').inner_text(), 'Resume')
        p.locator('.sheet .go').click()
        self.assertEqual(p.evaluate('timerSecs'),733)
        p.locator('.desk-reset').click()
        self.close_sheet()
        p.reload()
        self.assertEqual(p.locator('.ex-row.done .ex-name').all_text_contents(),['Knee to chest'])
        p.goto(self.url+'history.html')
        self.assertIn('Knee to chest',p.locator('#dayCol').inner_text())
        self.open_day(11)
        self.assertFalse(p.locator('.ex-row.done').count())
        p.locator('.log-btn').first.click()
        p.locator('input[data-i="0"][data-f="w"]').fill('20')
        p.locator('[aria-label="Log set 1"]').click()
        p.locator('[aria-label="Undo set 1"]').wait_for()

    def test_replacement_logs(self):
        self.open_day(4)
        p = self.page
        for week, day, name, kind in [
            (1, 'Mon', 'Seated band hamstring curl', 'band'),
            (1, 'Wed', 'Floor glute bridge', 'reps'),
            (12, 'Wed', 'DB hip thrust', 'lbs'),
        ]:
            p.evaluate("([w,d])=>{state.day=d;selectWeek(w)}", [week,day])
            button = p.locator(f'.log-btn[data-name="{name}"]')
            self.assertEqual(button.get_attribute('data-kind'), kind)
            button.click()
            weight = p.locator('input[data-i="0"][data-f="w"]')
            if kind == 'reps':
                self.assertEqual(weight.count(), 0)
            else:
                weight.fill('green' if kind == 'band' else '25')
            p.locator('[aria-label="Log set 1"]').click()
            p.locator('[aria-label="Undo set 1"]').wait_for()
            self.close_sheet()
        p.goto(self.url+'history.html')
        for text in ['Seated band hamstring curl','green','Floor glute bridge','DB hip thrust','25 lb']:
            self.assertIn(text, p.locator('#dayCol').inner_text())

    def test_progress_and_swaps(self):
        self.open_day(4)
        p=self.page
        self.open_day(12)
        p.locator('.ex-list .ex-row').click()
        self.assertIn('20 / 55',p.locator('.z2-num').inner_text())
        p.locator('.guide-start').click()
        for _ in range(20):
            if not p.locator('.sheet').count():
                break
            p.locator('.sheet .go').click()
        self.assertEqual(p.locator('.prog-pct').inner_text(),'100%')
        self.assertIn('1 / 3',p.locator('.move-goal').inner_text())
        p.evaluate("state.day='Sat'; selectWeek(7)")
        p.locator('.move-list .ex-tick').first.click()
        p.locator('.swap-btn').click()
        self.assertEqual(p.evaluate('[timerFormat,timerTabataWorkSecs,timerTabataRestSecs,timerTabataTotalSets]'),
                         ['tabata',10,60,3])
        p.locator('.swap-btn').click()
        self.assertEqual(p.evaluate('timerSecs'),1800)
        self.assertEqual(p.locator('.move-list .done').count(),1)

    def test_all_workouts(self):
        self.open_day(4)
        result=self.page.evaluate(r"""() => {
          const excluded = /dead[ -]?lift|\bRDL\b|block[ -]?pull/i;
          if(excluded.test(document.querySelector('#rulesList').textContent))throw Error('Old substitution');
          for(let round=1;round<=12;round++){
            for(let w=1;w<=12;w++)for(const day of LIFT_DAYS){
              const exercises=sessionFor(round,w,day);
              if(excluded.test(JSON.stringify(exercises)))throw Error('Round '+round+', '+w+day);
            }
          }
          const plans = new Set();
          let previous = [];
          for(let week=1;week<=12;week++) {
            const current = LIFT_DAYS.flatMap(d=>sessionFor(1,week,d).map(e=>e[0]));
            if(current.some(n=>previous.includes(n))) throw Error('Consecutive repeat, week '+week);
            previous=current;
            for(const day of DAYS_ORDER) {
              state.week=week; state.day=day; renderAll();
              const area=document.querySelector('#workoutPanel');
              if(day==='Sun')continue;
              if(excluded.test(area.innerText))throw Error(week+day);
              if(/bike|incline walk|step-up|low box|undefined|NaN/i.test(area.innerText))throw Error(week+day);
              const rows=[...area.querySelectorAll('.ex-row')];
              if(!rows.length || new Set(rows.map(r=>r.dataset.key)).size!==rows.length)throw Error('Keys '+week+day);
              if(LIFT_DAYS.includes(day))plans.add(sessionFor(1,week,day).map(e=>e[0]).join(';'));
              else if(!area.querySelector('.z2-tally'))throw Error('Missing cardio');
            }
          }
          return plans.size;
        }""")
        self.assertEqual(result,36)

    def test_calendar_settings_and_offline(self):
        p=self.page
        self.open_day(4)
        p.evaluate('openSettings()')
        p.select_option('#startDay','11')
        p.locator('button[onclick="saveStartDate()"]').click()
        self.assertEqual(p.evaluate('state.programStart'),'2027-01-18')
        self.assertEqual(p.locator('.active-d .dt').inner_text(),'11')
        # Automatic SW registration is HTTPS-only in tv.js.
        p.evaluate("async()=>{await navigator.serviceWorker.register('/sw.js'); await navigator.serviceWorker.ready}")
        p.wait_for_function('!!navigator.serviceWorker.controller')
        p.context.set_offline(True)
        response=p.reload()
        self.assertTrue(response.from_service_worker)
        self.assertEqual(p.evaluate('state.programStart'),'2027-01-18')
        p.locator('.guide-start').click()
        self.assertEqual(p.locator('.sheet h2').inner_text(),'Cat–cow')

    def test_existing_profile(self):
        self.open_day(4)
        self.page.evaluate("""localStorage.setItem('lehocky_garage_state',JSON.stringify({
           week:2,programStart:'2026-12-28',done:{'2-Mon':{s0:true,metcon_done:true}}
        }))""")
        self.page.reload()
        self.assertEqual(self.page.evaluate('state.week'),2)
        self.assertEqual(self.page.locator('.ex-row.done').count(),3)


if __name__ == '__main__':
    unittest.main()
