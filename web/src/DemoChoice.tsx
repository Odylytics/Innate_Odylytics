import { T } from './ui'
import { unlock } from './sound'

// Start of the demo (#/demo?choose=1): the sample-case workspace sits dimmed behind the options.
// Three cases (remote hijack, stolen phone, owner on a scam call); the case's start card then asks: play automatically or step through it yourself.
export default function DemoChoice() {
  return (
    <section className="choose" role="dialog" aria-modal="true" aria-labelledby="choose-title">
      <h1 id="choose-title" className="choose-title"><T k="chooseTitle" /></h1>
      <div className="choose-tiles">
      <a className="choose-tile primary" href="#/demo?story=remote" autoFocus onClick={unlock}>
        <b><T k="choiceRemote" /></b>
        <span className="choose-sub"><T k="choiceRemoteSub" /></span>
        <span className="choose-go" aria-hidden="true">▶</span>
      </a>
      <a className="choose-tile" href="#/demo?story=stolen" onClick={unlock}>
        <b><T k="choiceStolen" /></b>
        <span className="choose-sub"><T k="choiceStolenSub" /></span>
        <span className="choose-go" aria-hidden="true">▶</span>
      </a>
      <a className="choose-tile" href="#/demo?story=coached" onClick={unlock}>
        <b><T k="choiceCoached" /></b>
        <span className="choose-sub"><T k="choiceCoachedSub" /></span>
        <span className="choose-go" aria-hidden="true">▶</span>
      </a>
      </div>
    </section>
  )
}
