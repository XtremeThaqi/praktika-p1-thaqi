import Link from '../components/Link'
import ShopBand from '../components/ShopBand'

const email = 'anejiakneji55@outlook.com'

export default function ContactPage({ navigate }) {
  return (
    <ShopBand shop={{ slug: 'automjete', name: 'Kontakt' }} picture="mail" road>
      <h1 className="page-title">Na shkruaj.</h1>
      <p className="mt-3.5 max-w-[56ch] text-lg text-balance text-muted sm:text-xl">
        Regjistro biznesin tënd, korrigjo të dhënat ose reklamo te ne.
      </p>
      <div className="mt-6.5 flex flex-wrap gap-3 max-sm:flex-col">
        <a className="button-primary" href={`mailto:${email}`}>
          Dërgo email
        </a>
        <Link href="/bizneset" navigate={navigate} className="button-secondary">
          Eksploro katalogun
        </Link>
      </div>
      <p className="mt-5 font-medium break-all">{email}</p>
    </ShopBand>
  )
}
