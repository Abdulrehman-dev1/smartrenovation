import DangerButton from '@/Components/DangerButton';
import Modal from '@/Components/Modal';
import SecondaryButton from '@/Components/SecondaryButton';

type Props = {
    show: boolean;
    body?: string;
    confirmLabel?: string;
    busy?: boolean;
    onCancel: () => void;
    onConfirm: () => void;
};

export default function ConfirmDeleteModal({
    show,
    body = 'Are you sure you want to delete this image?',
    confirmLabel = 'Yes, delete',
    busy = false,
    onCancel,
    onConfirm,
}: Props) {
    return (
        <Modal show={show} onClose={() => !busy && onCancel()} maxWidth="md">
            <div className="p-6">
                <h2 className="text-lg font-semibold text-slate-900">Are you sure?</h2>
                <p className="mt-2 text-sm text-slate-600">{body}</p>
                <div className="mt-6 flex justify-end gap-3">
                    <SecondaryButton onClick={onCancel} disabled={busy}>
                        Cancel
                    </SecondaryButton>
                    <DangerButton onClick={onConfirm} disabled={busy}>
                        {busy ? 'Deleting…' : confirmLabel}
                    </DangerButton>
                </div>
            </div>
        </Modal>
    );
}
