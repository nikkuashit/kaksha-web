/** Read-only house + points card for the student profile and the parent's child page. */
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { housesApi } from '../../../services/api/housesApi'
import { ColourDot } from './campusUi'

export function MyHouseCard({ studentId }: { studentId?: string }) {
  const { t } = useTranslation('campus')
  const { data } = useQuery({ queryKey: ['houses', 'my'], queryFn: () => housesApi.my(), retry: false })
  const children = data?.children ?? []
  const child = studentId ? children.find((c) => c.student === studentId) : children[0]
  if (!child) {return null}
  const house = child.house
  return (
    <div className="bg-white rounded-lg border border-border p-4" data-testid="my-house-card">
      <h3 className="text-sm font-semibold text-foreground mb-2">{t('houses.myHouse')}</h3>
      {house ? (
        <div className="space-y-2">
          <p className="flex items-center gap-2 text-lg font-bold" style={{ color: house.colour }}>
            <ColourDot colour={house.colour} /> {house.name}
          </p>
          {house.motto && <p className="text-sm italic text-muted-foreground">{house.motto}</p>}
          <p className="text-sm">
            {t('houses.pointsLabel', { points: house.points })}
            {house.rank ? `, ${t('houses.rankLabel', { rank: house.rank })}` : ''}
          </p>
          {child.recent_points.length > 0 && (
            <ul className="text-xs text-muted-foreground space-y-0.5">
              {child.recent_points.map((p, i) => (
                <li key={i}>{p.date}: {p.points > 0 ? '+' : ''}{p.points} {p.reason}</li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">{t('houses.houseNotAssigned')}</p>
      )}
    </div>
  )
}
