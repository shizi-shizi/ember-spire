"""Audit existing R6 evidence without rerunning gameplay or rendering images."""
import base64
from datetime import datetime, timedelta, timezone
import hashlib
import json
from pathlib import Path
import re
import struct
import zlib

ROOT = Path(__file__).resolve().parent.parent
REPORTS = ROOT / 'reports'
STAMP = datetime.now(timezone(timedelta(hours=8))).isoformat(timespec='seconds')


def digest(path):
    return hashlib.sha256((ROOT / path).read_bytes()).hexdigest()


def load(name):
    return json.loads((REPORTS / ('v16-depth-' + name + '.json')).read_text())


def save(name, value):
    (REPORTS / ('v16-depth-' + name + '.json')).write_text(
        json.dumps(value, ensure_ascii=False, indent=2) + '\n')


engine, offline, build, balance, syntax = [
    load(name) for name in ('engine', 'offline', 'build', 'balance', 'syntax')]
summary, records = balance['summary'], balance['records']
checks = {}
checks['formalReportsPass'] = (engine['pass'] and offline['pass'] and syntax['pass']
    and all(summary['checks'].values()) and all(engine['checks'].values()))
checks['engineInputHashesMatch'] = all(
    digest(path) == expected for path, expected in engine['inputHashes'].items())
checks['selftestsAllPass'] = all(
    result['passed'] == result['total'] for result in engine['selftests'].values())
expected_counts = dict(cards=155, relics=65, events=42, codexEvents=39, enemies=40, characters=3)
checks['contentCounts'] = engine['counts'] == dict(expected_counts, schema=3)
checks['browserTargets'] = (len(offline['browser']) == 2
    and {x['label'] for x in offline['browser']} == {'folder', 'single'}
    and all(x['version'] == '16.0.0' and x['schema'] == 3
            and x['counts'] == expected_counts for x in offline['browser']))
checks['offlineZeroErrorsExternalFailed'] = all(
    not offline[key] for key in ('errors', 'external', 'failed'))

wins = sum(r['win'] for r in records)
timeouts = sum(r['steps'] > 4000 or r['cause'] == '超时' for r in records)
rate = round(100 * wins / len(records), 2)
characters = {}
for character in ('warden', 'herbalist', 'lamplighter'):
    group = [r for r in records if r['char'] == character]
    character_wins = sum(r['win'] for r in group)
    characters[character] = dict(runs=len(group), wins=character_wins,
        clearRate=round(100 * character_wins / len(group), 2))
spread = round(max(x['clearRate'] for x in characters.values())
    - min(x['clearRate'] for x in characters.values()), 2)
checks['balance1200RawRecords'] = (len(records) == summary['runs'] == 1200
    and wins == summary['wins'] and rate == summary['clearRate']
    and timeouts == summary['timeouts'] == 0 and 25 <= rate <= 45
    and characters == summary['characters'] and spread == summary['heroSpreadPP'] <= 15)
checks['balanceSeedSequence'] = all(
    r['seed'] == ((i * 7919 + 12345) & 0xffffffff)
    and r['char'] == ['warden', 'herbalist', 'lamplighter'][i % 3]
    and r['arch'] == ['ember', 'poison', 'guard'][(i // 3) % 3]
    for i, r in enumerate(records))
card_ids = ['cinderbrace', 'emberrelay', 'verdigrisloom', 'venomsplice', 'wickturn', 'cinderchorus']
content = {'cards': {}, 'relics': {}, 'events': {}, 'enemies': {}}
offer_slots = sum(len(r['cardOffers']) for r in records)
for card in card_ids:
    offers = sum(r['cardOffers'].count(card) for r in records)
    data = dict(offers=offers, offerSlots=offer_slots,
        offerPercent=round(100 * offers / offer_slots, 2),
        deckCopies=sum(r['newCardCopies'][card] for r in records),
        runsWithCopy=sum(r['newCardCopies'][card] > 0 for r in records),
        plays=sum(r['newCardPlays'][card] for r in records))
    content['cards'][card] = data
    checks['card:' + card] = (data == summary['newContent']['cards'][card]
        and all(data[key] > 0 for key in ('offers', 'deckCopies', 'plays')))
for relic, field in [('pulseanchor', 'recoveryCounterTriggers'), ('ashledger', 'emberSpendTriggers')]:
    data = dict(ownedRuns=sum(relic in r['relics'] for r in records),
        triggers=sum(r[field] for r in records))
    content['relics'][relic] = data
    checks['relic:' + relic] = data == summary['newContent']['relics'][relic] and data['triggers'] > 0
for event in ('v16cinderarchive', 'v16greenwick'):
    visits = sum(r['eventsSeen'].count(event) for r in records)
    content['events'][event] = dict(visits=visits,
        selectedChoices=summary['newContent']['events'][event]['selectedChoices'])
    checks['event:' + event] = visits == summary['newContent']['events'][event]['visits'] and visits > 0
for enemy, field in [('cinderarchivist', 'cinderArchivistTriggers'), ('returnscribe', 'returnScribeTriggers')]:
    reported = summary['newContent']['enemies'][enemy]
    data = dict(encounters=sum(r['enemiesSeen'].count(enemy) for r in records),
        runs=sum(enemy in r['enemiesSeen'] for r in records),
        effectiveMechanicTriggers=sum(r[field] for r in records), rawRecordCounter=field,
        originalSummaryMechanicTriggers=reported['mechanicTriggers'])
    content['enemies'][enemy] = data
    checks['enemy:' + enemy] = (data['encounters'] == reported['encounters']
        and data['runs'] == reported['runs']
        and data['effectiveMechanicTriggers'] == reported['pulseClears'] > 0)
counter_note = ('Original balance summary.newContent.enemies mechanicTriggers falls through to '
    'cinderRegistrarCracks for both V16 enemies (92 each). Use raw record counters '
    'cinderArchivistTriggers=120 and returnScribeTriggers=13, also correctly stored as pulseClears. '
    'The original report is preserved. This derived reporting correction does not change gameplay, '
    'wins, seeds, timeouts, or the conclusion that both mechanics occurred.')

checks['buildSizeAndHash'] = ((ROOT / build['output']).stat().st_size == build['bytes']
    and digest(build['output']) == build['sha256'])
html = (ROOT / build['output']).read_text()
payload = json.loads(re.search(
    r'<script type="application/json" id="ember-package">(.*?)</script>', html, re.S).group(1))
packed_size, encoded = payload['js']['data']
alphabet = b'!#$%()*+,-.0123456789:;=@ABCDEFGHIJKLMNOPQRSTUVWXYZ[]^_abcdefghijklmnopqrstuvwxyz{|}~'
standard = b'0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!#$%&()*+-;<=>?@^_' + bytes([96]) + b'{|}~'
packed = base64.b85decode(encoded.encode().translate(bytes.maketrans(alphabet, standard)))[:packed_size]
package_js = zlib.decompress(packed, -15)
script_paths = re.findall(r'<script src="([^"]+)"></script>', (ROOT / 'index.html').read_text())
source_js = ';\n'.join(re.sub(r'(?m)^//# sourceMappingURL=.*$', '',
    (ROOT / path).read_text()) for path in script_paths).encode()
checks['packageJavaScriptMatchesCurrentSources'] = (package_js == source_js
    and len(package_js) == payload['js']['size'])

shots = []
reported_shots = {x['path']: x for x in offline['screenshots']}
for path in sorted((ROOT / 'shots/v16-depth').glob('*/*.png')):
    relative = str(path.relative_to(ROOT))
    with path.open('rb') as handle:
        header = handle.read(24)
    width, height = struct.unpack('>II', header[16:24])
    item = dict(path=relative, bytes=path.stat().st_size, width=width, height=height,
        sha256=digest(relative), listedInOfflineReport=relative in reported_shots)
    checks['png:' + relative] = header[:8] == b'\x89PNG\r\n\x1a\n' and (width, height) == (844, 390)
    if relative in reported_shots:
        expected = reported_shots[relative]
        checks['pngReport:' + relative] = all(
            item[key] == expected[key] for key in ('sha256', 'width', 'height'))
    shots.append(item)
checks['shotInventory'] = (len(shots) == 30 and len(reported_shots) == 29
    and set(reported_shots).issubset({x['path'] for x in shots})
    and sum('/final/' in x['path'] for x in shots) == 28)
for folder in (ROOT / 'shots/v16-depth/final').glob('folder-*.png'):
    single = folder.with_name(folder.name.replace('folder-', 'single-', 1))
    checks['pairedShot:' + folder.stem] = (single.exists()
        and digest(str(folder.relative_to(ROOT))) == digest(str(single.relative_to(ROOT))))

expected_versions = ['v1', 'v2', 'v2.1'] + ['v' + str(n) for n in range(3, 16)]
checks['legacyVersions'] = ([x['source'] for x in engine['schemaMigrations']] == expected_versions
    and all(x['valid'] and x['schema'] == 3 and x['pulseReturnsDefaulted']
            for x in engine['schemaMigrations']))
checks['browserLegacyMigration'] = (len(offline['migrations']) == 2
    and {x['label'] for x in offline['migrations']} == {'folder', 'single'}
    and all(x['oldSchema'] == x['v15Schema'] == 3
        and all(x[key] for key in ('oldValid', 'oldSeed', 'oldPulse', 'v15Valid', 'v15Seed', 'v15Pulse'))
        for x in offline['migrations']))
migration = dict(date=STAMP, derivedFromExistingEvidence=True, rerun=False, saveSchema=3,
    sources={name: digest(name) for name in ('reports/v16-depth-engine.json', 'reports/v16-depth-offline.json')},
    engineVersions=engine['schemaMigrations'], browser=offline['migrations'],
    seedDeterminism=engine['checks']['seedDeterminism'],
    weeklySeedStable=engine['checks']['weeklySeedStable'],
    weeklySettlementIdempotent=engine['checks']['weeklySettlementIdempotent'],
    **{'pass': checks['legacyVersions'] and checks['browserLegacyMigration']})
save('migration', migration)
audit = dict(date=STAMP, checkpoint='EMBER-SPIRE-V16-DEPTH-R7',
    mode='programmatic evidence audit only; no gameplay/build/browser reruns; no image viewing or attachment',
    **{'pass': all(checks.values())}, checks=checks, version='16.0.0', schema=3, counts=engine['counts'],
    sources={str(p.relative_to(ROOT)): dict(bytes=p.stat().st_size, sha256=digest(str(p.relative_to(ROOT))))
        for p in sorted(REPORTS.glob('v16-depth-*.json')) if p.name != 'v16-depth-finalization.json'},
    balance=dict(runs=len(records), wins=wins, clearRate=rate, timeouts=timeouts,
        characters=characters, heroSpreadPP=spread, newContent=content,
        pulseReturns=sum(r['pulseReturns'] for r in records), reportCounterCaveat=counter_note),
    build=build, packageJavaScript=dict(scripts=script_paths, bytes=len(package_js),
        sha256=hashlib.sha256(package_js).hexdigest(), matchesCurrentSources=checks['packageJavaScriptMatchesCurrentSources']),
    browser=offline['browser'], migrationReport='reports/v16-depth-migration.json',
    screenshotManifest=shots, screenshotReportEntries=len(reported_shots),
    imageReview=dict(viewed=False, attached=False, decodedPixels=False,
        method='PNG signature/IHDR dimensions and SHA-256 only',
        supervisorReview='Use the 30 paths in screenshotManifest. R7 explicitly prohibits image context input.',
        beforeCaveat='Existing before/menu files are retained; R7 does not establish that they depict the unmodified v15 baseline.'),
    selftestCountNote='Node engine 94 includes two harness wrapper assertions; browser engine 92. Both pass; cards 20 and depth 43 in both contexts.')
save('finalization', audit)
failed = [key for key, passed in checks.items() if not passed]
print(json.dumps(dict(**{'pass': audit['pass']}, audit='reports/v16-depth-finalization.json',
    migration='reports/v16-depth-migration.json', balance=f'{wins}/{len(records)} ({rate:.2f}%)',
    timeouts=timeouts, screenshots=len(shots), checks=len(checks), failed=failed), ensure_ascii=False))
if failed:
    raise SystemExit(1)
