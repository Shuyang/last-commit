// Terminal tests: what players might type into the Prismbook terminal (Shuyang 12-06).
// Runs the real game in headless Chromium, starts chapter 5 and types into the terminal through
// the same path the input box uses. Checks the output, that nothing leaves the story stuck,
// and that no page error happens.
//   npx vite build && npx vite preview --port 4174, then
//   node tools/playtest/terminal.mjs [http://localhost:4174/?test]   (needs playwright-core; CHROME=path to use a system Chrome)
import { chromium } from 'playwright-core'

const url = process.argv[2] || 'http://localhost:4174/?test'
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] } : {})
const page = await browser.newPage({ viewport: { width: 960, height: 600 } })
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
await page.goto(url)
await page.waitForFunction(() => window.__lc, null, { timeout: 60000 })
await page.evaluate(() => { localStorage.clear(); window.__lc.startGame(5) })
await page.waitForFunction(() => window.__lc.G().chapter === 5 && window.__lc.G().phase === 'play', null, { timeout: 60000 })
await page.waitForTimeout(4000)
// the story's own opening waits on the lid; keep the terminal open and out of its way
await page.evaluate(() => window.__lc.G().set({ lid: true, tab: 'term', popup: null }))

let pass = 0
let fail = 0
const lines = () => page.evaluate(() => window.__lc.G().term.lines.length)
async function type(v, wait = 250) {
  await page.evaluate((v) => {
    const { G, termLine } = window.__lc
    const st = G()
    if (st.term.raw) st.term.raw(v)
    else termLine(v)
  }, v)
  await page.waitForTimeout(wait)
}
async function check(name, cmds, expect, { state, wait } = {}) {
  const from = await lines()
  for (const c of [].concat(cmds)) await type(c, wait)
  const out = await page.evaluate((from) => window.__lc.G().term.lines.slice(from).join('\n'), from)
  const st = await page.evaluate(() => { const s = window.__lc.G(); return { prompt: s.term.prompt, raw: !!s.term.raw, secret: !!s.term.secret, busy: !!s.term.busy, hint: s.term.hint, repo: s.repo || {}, flags: s.flags } })
  let ok = !expect || expect.test(out)
  if (ok && state) ok = state(st)
  if (ok) pass++
  else fail++
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : `\n     typed: ${JSON.stringify(cmds)}\n     got: ${out.slice(0, 400).replace(/\n/g, '\n          ')}\n     prompt: ${st.prompt}`}`)
}
const remote = (st) => /^dimitri@gw-credits-01:/.test(st.prompt) && !st.raw && !st.secret
const local = (st) => /@prismbook:~\$$/.test(st.prompt) && !st.secret

// --- local shell ------------------------------------------------------------
await page.evaluate(() => { const { G } = window.__lc; G().termSet({ handler: null, raw: null, secret: false, cwd: '~', prompt: `${G().nick}@prismbook:~$` }); G().set({ flags: { ...G().flags, loggedIn: false } }) })
await check('help', 'help', /ssh/, { state: local })
await check('LS in caps', 'LS', /Downloads/, { state: local })
await check('spaces + ls -a', '   ls    -a  ', /ian_was_here/, { state: local })
await check('typo', 'sl', /command not found/, { state: local })
await check('git before ssh', 'git status', /ssh dimitri@10\.0\.3\.1/, { state: local })
await check('ssh with no host', 'ssh', /Could not resolve|usage/i, { state: local })
await check('ssh wrong host', 'ssh google.com', /Could not resolve/, { state: local })
await check('ssh asks for the password', 'ssh dimitri@10.0.3.1', /password|Logoog|10\.0\.3\.1/i, { state: (s) => s.secret })
await check('wrong password', 'hunter2', /Permission denied/, { state: (s) => s.secret })
await check('a command at the password prompt cancels', 'ls', /\^C[\s\S]*Downloads/, { state: local })
await check('ssh without user@', 'ssh 10.0.3.1', null, { state: (s) => s.secret })
await check('password with caps and spaces', '  Crape Myrtle ', /Last login/, { state: remote })
await check('exit', 'exit', null, { state: local })
await check('ssh again: no password', 'ssh dimitri@10.0.3.1', null, { state: remote })
await page.evaluate(() => { const { G } = window.__lc; G().set({ flags: { ...G().flags, loggedIn: false } }) })
await check('exit, then 紫薇 as the password', ['exit', 'ssh dimitri@10.0.3.1', '紫薇'], /Last login/, { state: remote })

// --- remote shell -----------------------------------------------------------
await check('pwd', 'pwd', /\/home\/dimitri/, { state: remote })
await check('ls', 'ls', /credits/, { state: remote })
await check('cd nowhere', 'cd nowhere', /No such file/, { state: remote })
await check('cd credits', 'cd credits', null, { state: (s) => /~\/credits\$$/.test(s.prompt) })
await check('ls -a in credits', 'ls -a', /humans\.txt/, { state: remote })
await check('cat README', 'cat README.md', /No agents/, { state: remote })
await check('cat missing', 'cat nothing.txt', /No such file/, { state: remote })
await check('cat a directory', 'cat ..', /Is a directory|No such/, { state: remote })
await check('Git Log in caps', 'Git log', /3f9a1c2/, { state: remote })
await check('git log --oneline', 'git log --oneline', /wip: finish tomorrow/, { state: remote })
await check('git status', 'git status', /branch|nothing|modified|changes/i, { state: remote })
await check('git diff', 'git diff', null, { state: remote })
await check('git show HEAD', 'git show', /finish tomorrow/, { state: remote })
await check('git show bad hash', 'git show zzzzzzz', /fatal/, { state: remote })
await check('git foo', 'git foo', /not a git command/, { state: remote })
await check('cat ~/.bashrc shows the git wrapper', 'cat ~/.bashrc', /commit -a/, { state: remote })
await check('cat ~/.gitconfig shows alias ci', 'cat ~/.gitconfig', /ci = commit -a/, { state: remote })
await check('type git', 'type git', /git is a function[\s\S]*commit -a/, { state: remote })
await check('git config --list', 'git config --list', /alias\.ci=commit -a/, { state: remote })
await check('ls -a ~ shows dotfiles', 'ls -a ~', /\.bashrc[\s\S]*\.gitconfig/, { state: remote })
await check('git add nothing', 'git add', /Nothing specified/, { state: remote })
await check('git commit too early', 'git commit', /还不是时候|nothing/, { state: remote })
await check('vim before the names', 'vim humans.txt', /readonly/, { state: remote })
await check('cat humans.txt (long)', 'cat humans.txt', /TODO/, { state: remote, wait: 7500 })
await check('cd .. and back', ['cd ..', 'cd credits'], null, { state: (s) => /~\/credits\$$/.test(s.prompt) })

// --- vim menus ----------------------------------------------------------------
await page.evaluate(() => window.__lc.G().flag('vimReady'))
await check('vim humans.txt opens a menu', 'vim humans.txt', /1\)/, { state: (s) => /^choose/.test(s.prompt) })
await check('nonsense at the menu', 'hello', /please enter/, { state: (s) => /^choose/.test(s.prompt) })
await check(':wq picks the edit', ':wq', /choose \[1-\d\]: 1/, { wait: 1500 })
// Dimitri's count chat (5-14n) plays in between: send Yao's line when it waits for Enter
const sender = setInterval(() => page.evaluate(() => { const { G, emit } = window.__lc; if (G().suggest) emit('sent') }).catch(() => {}), 400)
// whatever menus follow (the TODO line, Dimitri, Yao Xu): answer with vim-ish / digit inputs
for (const a of ['ZZ', '１', '1', '1', '1']) {
  let p = ''
  for (let i = 0; i < 240 && !/^choose/.test(p) && !/humans\.txt" written/.test(await page.evaluate(() => window.__lc.G().term.lines.slice(-3).join(' '))); i++) { await page.waitForTimeout(500); p = await page.evaluate(() => window.__lc.G().term.prompt) }
  if (!/^choose/.test(p)) break
  await type(a, 1500)
}
clearInterval(sender)
await page.waitForTimeout(1500)
await check('humans.txt saved', [], null, { state: (s) => remote(s) && Array.isArray(s.repo.added) })
await check('vim scroll.js', 'vim scroll.js', /scroll\.js/, { state: (s) => /^choose/.test(s.prompt) })
await check(':q! at the scroll menu', ':q!', null, { wait: 1200 })
let p = await page.evaluate(() => window.__lc.G().term.prompt)
if (/^choose/.test(p)) await type('1', 1200)
await check('back at the shell after vim', [], null, { state: (s) => remote(s) && !!s.repo.scroll })
await check('vim on another file', 'vim notes.txt', /New File|readonly|:q/, { state: remote })

// --- commit -------------------------------------------------------------------
await page.evaluate(() => { const { G } = window.__lc; G().set({ repo: { ...(G().repo || {}), edited: true, scroll: G().repo?.scroll || 'loop', staged: false, committed: false } }); globalThis.__lcAllowCommit((m) => { window.__committed = m }) })
await check('git add .', 'git add .', null, { state: (s) => s.repo.staged })
await page.evaluate(() => { const { G } = window.__lc; G().set({ repo: { ...G().repo, staged: false } }) })
await check('git commit opens the COMMIT_EDITMSG editor', 'git commit', /COMMIT_EDITMSG[\s\S]*Changes to be committed[\s\S]*INSERT/, { state: (s) => s.raw && s.prompt === '>' })
// grey `today` ghost: not before ~5 s idle, there by ~6.5 s (Shuyang 12-10: 20 s was too long)
{
  const hint = () => page.evaluate(() => window.__lc.G().term.hint)
  await page.evaluate(() => window.__lc.G().set({ lid: true, tab: 'term' })) // the timer only runs with the terminal in front
  await page.waitForTimeout(3000)
  const early = await hint()
  await page.waitForTimeout(3500)
  const late = await hint()
  const ok = !early && late === 'today'
  console.log(`${ok ? 'ok  ' : 'FAIL'} grey today after ~5 s idle${ok ? '' : ` (3 s: ${early}, 6.5 s: ${late})`}`)
  if (ok) pass++
  else fail++
}
await check('a command typed as the message is refused', 'git status', /不是命令/, { state: (s) => s.raw })
await check('a # line is ignored', '# hello', /# 开头/, { state: (s) => s.raw })
await check('an empty line is not a message', '', /提交说明/, { state: (s) => s.raw })
await check(':q aborts the commit', ':q', /Aborting commit/, { state: (s) => remote(s) && !s.repo.committed && !s.raw })
await check('git commit again opens the editor', 'git commit', /COMMIT_EDITMSG/, { state: (s) => s.raw })
await check('quoted message', '"finish today"', /COMMIT_EDITMSG" 1L written[\s\S]*\[main \w+\] finish today/, { state: (s) => remote(s) && s.repo.committed && s.repo.msg === 'finish today', wait: 2500 })
await check('commit again', 'git commit', /nothing to commit/, { state: remote })
await page.evaluate(() => { const { G } = window.__lc; G().set({ repo: { ...G().repo, committed: false, staged: false } }) })
await check('one-shot -m with spaces', 'git commit -m "for everyone, today"', /\] for everyone, today/, { state: (s) => remote(s) && s.repo.msg === 'for everyone, today', wait: 2500 })
await page.evaluate(() => { const { G } = window.__lc; G().set({ repo: { ...G().repo, committed: false, staged: false } }) })
await check('-m "" opens the editor, a message there commits', ['git commit -m ""', 'today'], /\] today/, { state: (s) => remote(s) && s.repo.msg === 'today', wait: 2500 })
await page.evaluate(() => { const { G } = window.__lc; G().set({ repo: { ...G().repo, committed: false, staged: false } }) })
await check('git add -A then commit -am', ['git add -A', "git commit -am 'single quotes'"], /\] single quotes/, { state: (s) => remote(s) && s.repo.msg === 'single quotes', wait: 2500 })

// 4-9 (script 9d36dd1): one log per channel; the team's #hce log runs on into #campus-watch
await check('ls ~/ircd', ['cd ~/ircd', 'ls'], /ircd\.conf\s+hce\.log\s+campus-watch\.log/, { state: remote })
// script eb368c2: a hold after Asha's quit, then the last lines one by one; campus-watch.log is the player's own cat
await check('cat hce.log holds, then offers campus-watch.log', 'cat hce.log', /joined #hce[\s\S]*asha has quit[\s\S]*2035-08-29 07:31/, { state: (s) => remote(s) && !s.busy && s.hint === 'cat campus-watch.log' && !s.flags.readLog, wait: 16000 })
await check('cat campus-watch.log', 'cat campus-watch.log', /2043-03-18/, { state: (s) => remote(s) && !!s.flags.readLog && !s.hint, wait: 1500 })
await check('ircd.conf lists both channels', 'cat ircd.conf', /#hce[\s\S]*#campus-watch/, { state: remote })

console.log(`\n${pass} passed, ${fail} failed${errors.length ? `, ${errors.length} page errors:\n  ` + errors.join('\n  ') : ''}`)
await browser.close()
process.exit(fail || errors.length ? 1 : 0)
