import Button from './Button';
import Modal from './Modal';

export default function ConfirmDialog({ open, title = 'Confirm action', description, confirmLabel = 'Confirm', onConfirm, onClose, danger }) {
  return (
    <Modal
      open={open}
      title={title}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm}>{confirmLabel}</Button>
        </>
      }
    >
      <p className="text-sm leading-6 text-text-muted">{description}</p>
    </Modal>
  );
}
