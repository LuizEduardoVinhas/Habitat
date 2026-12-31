import {
  submissionStatusLabels,
  submissionStatusTone,
  type SubmissionStatus,
} from '../../api/submissions'
import { Icon, type IconName } from '../../components/Icon'

const statusIcons: Record<SubmissionStatus, IconName> = {
  PENDING: 'clock',
  REVIEWED: 'check',
}

export default function SubmissionStatusBadge({ status }: { status: SubmissionStatus }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${submissionStatusTone[status]}`}>
      <Icon name={statusIcons[status]} className="h-3.5 w-3.5" />
      {submissionStatusLabels[status]}
    </span>
  )
}
