import Link from '../components/Link'
import Icon from '../components/Icon'

const email = 'anejiakneji55@outlook.com'
const reasons = [
  'Regjistrimi i një biznesi',
  'Korrigjime ose përditësime të të dhënave',
  'Kërkesa për reklamim',
]

export default function ContactPage({ navigate }) {
  return (
    <section className="container py-10 sm:py-14">
      <div className="grid gap-8 md:grid-cols-2 md:items-start lg:gap-14">
        <div className="min-w-0">
          <p className="eyebrow">Kontakt</p>
          <h1 className="page-title mt-4">
            Një katalog më i dobishëm, së bashku.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-8 text-muted sm:text-lg">
            Për regjistrimin e bizneseve, korrigjime ose përditësime të të
            dhënave dhe kërkesa për reklamim, na shkruaj me email.
          </p>
        </div>
        <section className="min-w-0 rounded-2xl border border-line bg-white p-6 sm:p-8">
          <p className="eyebrow">Kanali i kontaktit</p>
          <h2 className="card-title mt-3 text-forest">Na shkruaj me email</h2>
          <p className="mt-4 leading-7 text-muted">
            Dërgo kërkesën tënde në{' '}
            <a
              className="inline-flex min-h-11 items-center break-all font-semibold text-forest underline underline-offset-4"
              href={`mailto:${email}`}
            >
              {email}
            </a>
          </p>
          <ul className="mt-5 space-y-3 border-t border-line pt-5 text-sm">
            {reasons.map((reason) => (
              <li key={reason} className="flex items-start gap-3">
                <Icon className="mt-0.5 size-4 shrink-0 text-forest" />
                {reason}
              </li>
            ))}
          </ul>
          <Link
            href="/bizneset"
            navigate={navigate}
            className="button-primary mt-7"
          >
            Eksploro katalogun
          </Link>
        </section>
      </div>
    </section>
  )
}
