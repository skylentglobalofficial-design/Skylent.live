import { toast as sonnerToast } from "sonner";

export const toast = (props: { title?: string; description?: string; variant?: string }) => {
  if (props.variant === "destructive") {
    sonnerToast.error(props.title || "Error", { description: props.description });
  } else {
    sonnerToast.success(props.title || "Notice", { description: props.description });
  }
};

export function useToast() {
  return {
    toast,
    dismiss: () => {},
    toasts: [],
  };
}
