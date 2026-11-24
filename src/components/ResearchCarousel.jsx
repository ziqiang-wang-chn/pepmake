import './ResearchCarousel.css'

const sources = [
  ['NEJM', 'nejm.org'],
  ['Nature Medicine', 'nature.com'],
  ['JAMA', 'jamanetwork.com'],
  ['The Lancet', 'thelancet.com'],
  ['UC San Diego Health', 'health.ucsd.edu'],
  ['Associated Press', 'apnews.com'],
  ['The Guardian', 'theguardian.com'],
  ['CNN', 'cnn.com'],
  ['BBC World Service', 'bbc.com'],
  ['STAT', 'statnews.com'],
]

export function ResearchCarousel() {
  return (
    <section aria-labelledby="research-heading" className="research-carousel">
      <div className="section-container">
        <h2 id="research-heading">Peptide Research in the News</h2>
        <div className="research-viewport">
          <div className="research-track">
            {[false, true].map((duplicate) => (
              <div key={String(duplicate)} className="research-logo-group" aria-hidden={duplicate || undefined}>
                {sources.map(([name, domain]) => (
                  <div key={name} className="research-logo">
                    <img
                      src={`https://www.google.com/s2/favicons?domain=${domain}&sz=128`}
                      alt={name}
                      width="48"
                      height="48"
                      decoding="async"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
        <p className="research-footer">Independent coverage of the cited medicines and studies.</p>
      </div>
    </section>
  )
}
