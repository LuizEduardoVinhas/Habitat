import { statusLabels, statusTone, type AppointmentStatus } from '../../api/appointments'
import { Icon, type IconName } from '../../components/Icon'

const statusIcons: Record<AppointmentStatus, IconName> = {
  PENDING: 'clock',
  CONFIRMED: 'check',
  CANCELLED: 'close',
}

export default function StatusBadge({ status }: { status: AppointmentStatus }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${statusTone[status]}`}>
      <Icon name={statusIcons[status]} className="h-3.5 w-3.5" />
      {statusLabels[status]}
    </span>
  )
}
