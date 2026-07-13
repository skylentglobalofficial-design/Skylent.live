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
  onSuccess?: () => void;
  /** Pre-select class when adding a student (e.g. from class filter). */
  defaultBatchId?: string;
}) => {
  const roleLabel = role.charAt(0).toUpperCase() + role.slice(1);
  const title = editingUser ? `Update ${roleLabel}` : `Add ${roleLabel}`;
  const description = editingUser
    ? "Update account details"
    : role === "student"
      ? "Create a student account and assign them to a class."
      : `Add a new ${role} account.`;
  const onSuccessPlus = () => {
    setOpen(false);
    onSuccess?.();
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
