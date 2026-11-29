/**
 * A button that asks before doing something that writes.
 *
 *   <ConfirmButton
 *     title="Cancel this request?"
 *     description="The client gets an SMS."
 *     confirmLabel="Cancel request"
 *     destructive
 *     onConfirm={() => actions.cancel(id)}
 *     buttonProps={{ variant: "outline" }}
 *   >
 *     Cancel request
 *   </ConfirmButton>
 */
import { useState, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface ConfirmButtonProps {
  children: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  confirmLabel: ReactNode;
  destructive?: boolean;
  disabled?: boolean;
  /** Return false to keep the dialog open (for example after an error). */
  onConfirm: () => Promise<boolean | void> | boolean | void;
  buttonProps?: ButtonProps;
}

export function ConfirmButton({
  children,
  title,
  description,
  confirmLabel,
  destructive,
  disabled,
  onConfirm,
  buttonProps,
}: ConfirmButtonProps) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const confirm = async () => {
    setBusy(true);
    try {
      const result = await onConfirm();
      if (result !== false) setOpen(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={(next) => !busy && setOpen(next)}>
      <AlertDialogTrigger asChild>
        <Button disabled={disabled} {...buttonProps}>
          {children}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          {description && <AlertDialogDescription>{description}</AlertDialogDescription>}
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2">
          <AlertDialogCancel disabled={busy}>Back</AlertDialogCancel>
          <Button variant={destructive ? "destructive" : "default"} onClick={confirm} disabled={busy}>
            {busy && <Loader2 className="animate-spin" aria-hidden />}
            {confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
