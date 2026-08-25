import Modal from "@/components/global/Modal";
import UniversalUserForm from "@/components/auth/UniversalUserForm";
import type { user, UserRole } from "@/types";

const UserDialog = ({
  open,
  setOpen,
  editingUser,
  role,
  onSuccess,
  defaultBatchId,
}: {
  setOpen: (open: boolean) => void;
  open: boolean;
  editingUser: user | null;
  role: UserRole;
  onSuccess?: (created?: { name: string; email: string; password: string }) => void;
  /** Pre-select class when adding a student (e.g. from class filter). */
  defaultBatchId?: string;
}) => {
  const roleLabel = role.charAt(0).toUpperCase() + role.slice(1);
  const title = editingUser ? `Update ${roleLabel}` : `Invite ${roleLabel}`;
  const description = editingUser
    ? "Update account details"
    : "Enter name, email and a password. We will show the password so you can share it.";
  const onSuccessPlus = (created?: { name: string; email: string; password: string }) => {
    setOpen(false);
    onSuccess?.(created);
  };
  return (
    <Modal
      title={title}
      description={description}
      open={open}
      setOpen={setOpen}
    >
      <UniversalUserForm
        type={editingUser ? "update" : "create"}
        role={role}
        initialData={editingUser}
        defaultBatchId={defaultBatchId}
        onSuccess={onSuccessPlus}
      />
    </Modal>
  );
};

export default UserDialog;
