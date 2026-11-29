"""Exercise the live StarCraft chat with the installed, pinned MiniLM encoder."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright

from browser_consent_fixture import CONSENT_FIXTURE

ROOT = Path(__file__).resolve().parents[3]
SCREENSHOT_QUERY = 'what is good scr option'
OPTIONS = [
    SCREENSHOT_QUERY,
    "what's a good sc:r option?",
    'scr ai suggestions',
    'good option for me with scr?',
    'decent choice for starcraft remastered?',
    'anything solid to play against ai on scr?',
    'I have Starcraft remastered, what do you recommend',
    "I'm on SCR, what should I install?",
]
SCHNAIL = {
    'i dont see starcraft remastered in SCHNAIL': 'Settings',
    'remastered is missing from my schnail menu': 'installation folder',
    'how do i turn on hd visuals in schnail?': 'keep HD graphics active',
    'does schnail scr run on mac or linux?': 'Windows-only',
    'battle.net sign in for schnail': 'Battle.net sign-in',
    'which bots are compatible with scr in schnail?': 'BWAPI 4.4-compatible bots',
    'schnail only shows 1.16.1': 'Settings',
}
GENTLE = [
    'Which do I choose if I have SCR?',
    'I have Starcraft Remastered, which one do I choose?',
]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


def check(origin):
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path='/usr/bin/google-chrome', headless=True, args=['--no-sandbox'])
        context = browser.new_context(service_workers='block')
        context.add_init_script(CONSENT_FIXTURE)
        blocked, page_errors = [], []

        def only_local(route):
            request = route.request
            if (request.url.startswith((origin + '/', 'blob:', 'data:'))
                    and request.method == 'GET' and request.post_data is None):
                route.continue_()
            else:
                blocked.append(request.url)
                route.abort()

        context.route('**/*', only_local)
        page = context.new_page()
        page.on('pageerror', lambda error: page_errors.append(str(error)))
        page.goto(origin + '/guides/StarcraftBWAPI.html')
        page.wait_for_selector('.guide-assistant-controls', state='attached')
        page.wait_for_function("document.documentElement.dataset.guideChat === 'ready'")
        page.click('#main-nav [href="#ai-assistant"]')

        def ask(question):
            page.evaluate('scAiClear()')
            page.fill('#sc-ai-input', question)
            reply = page.evaluate('scAiSend()')
            assert reply is not None, question
            return reply

        def expect_knowledge(question, selector, expected_text):
            reply = ask(question)
            assert reply['decision'] == 'answer', (question, reply)
            assert reply['routeOrigin'] == 'reviewed-knowledge' and reply['knowledge']['factIds'], (question, reply)
            assert reply['sources'][0]['locator'] == selector and expected_text in reply['text'], (question, reply)
            assert selector in page.locator('#sc-ai-chat .ga-msg-source').last.inner_text()
            return reply

        for question in OPTIONS:
            reply = expect_knowledge(question, '#remastered-options', 'two supported options')
            if question.startswith('good option'):
                assert reply['dialoguePacket']['entityId'] == 'starcraft:ai-options-remastered-options', reply
        for question, expected_text in SCHNAIL.items():
            expect_knowledge(question, '#schnail-remastered', expected_text)

        comparison = expect_knowledge('what are my options?', '#getting-started .grid', 'BWAILauncher')
        assert comparison['dialoguePacket']['entityId'] == 'starcraft:ai-options', comparison
        recommended = ask('I want to stay in StarCraft Remastered without an external launcher, which option should I choose?')
        assert recommended['decision'] == 'answer' and recommended['consultation']['focusEntityId'] == 'starcraft:remastered-map', recommended
        assert 'Remastered SCM Map' in recommended['text'], recommended
        for question in ['good option for me with scr on Mars?', 'does schnail require battle.net for 1.16.1?']:
            reply = ask(question)
            assert reply['decision'] != 'answer', (question, reply)

        gentle = page.evaluate('''async questions => {
            const {buildStarcraftRecords} = await import('/guides/js/assistant/adapters/starcraft.js');
            const {createAssistant} = await import('/guides/js/assistant/engine.js');
            const overlay = await (await fetch('/guides/data/assistant/starcraft.json')).json();
            const records = buildStarcraftRecords(document, overlay);
            return questions.map(question => createAssistant({gameId: 'starcraft', records}).answer(question, {spoiler: 'gentle'}));
        }''', GENTLE)
        for reply in gentle:
            assert reply['decision'] == 'answer' and reply['recordIds'] == ['starcraft:ai-options:comparison'], reply
            assert 'compares three options' in reply['text'], reply

        live_model = page.evaluate("""async () =>
            (await import('/guides/js/assistant/intent-runtime.js')).intentRuntime.state.metadata?.realModelInference
        """)
        assert live_model, 'The production MiniLM worker must run'

        # The classifier can work while a subsequent query embedding fails.
        page.evaluate("""async () => {
            const {intentRuntime} = await import('/guides/js/assistant/intent-runtime.js');
            intentRuntime.encode = async () => { throw new Error('Simulated query embedding failure'); };
        }""")
        for question in [SCREENSHOT_QUERY, "what's a good sc:r option?", 'good option for me with scr?']:
            expect_knowledge(question, '#remastered-options', 'two supported options')
        scoped = ask('what is good scr option on Linux')
        assert all(source['locator'] != '#remastered-options' for source in scoped['sources']), scoped

        assert not blocked and not page_errors, {'blockedRequests': blocked, 'pageErrors': page_errors}
        print(f'Chrome {browser.version}: {len(OPTIONS) + len(SCHNAIL) + 2} chat cases, '
              '3 scope checks, 2 gentle controls, 3 embedding failure cases, 0 page errors')
        browser.close()


if __name__ == '__main__':
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(QuietHandler, directory=str(ROOT))) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            check(f'http://127.0.0.1:{server.server_port}')
        finally:
            server.shutdown()
