const [acknowledging, setAcknowledging] = React.useState(false);
const [acknowledged, setAcknowledged] = React.useState(false);
const [ackError, setAckError] = React.useState<string | null>(null);

const handleAcknowledgeClick = async () => {
  if (!onAcknowledge || !notice || acknowledging || acknowledged) return;
  setAckError(null);
  setAcknowledging(true);
  try {
    await onAcknowledge(notice.id);
    setAcknowledged(true);
  } catch (err: any) {
    setAckError(err?.message || 'Acknowledge failed');
  } finally {
    setAcknowledging(false);
  }
};
