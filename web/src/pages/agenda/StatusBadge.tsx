import { statusLabels, statusTone, type AppointmentStatus } from '../../api/appointments'

export default function StatusBadge({ status }: { status: AppointmentStatus }) {
  return (
    <span className={`inline-flex shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${statusTone[status]}`}>
      {statusLabels[status]}
    </span>
  )
}
