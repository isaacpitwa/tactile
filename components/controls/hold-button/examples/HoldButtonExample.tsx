// Usage example. Becomes the React Native snippet on the docs page.
import { HoldButton } from "../controls/HoldButton";

export function HoldButtonExample({ onDelete }: { onDelete: () => void }) {
  return (
    <HoldButton
      label="Hold to delete account"
      confirmedLabel="Deleted"
      onConfirm={onDelete}
      style={{ alignSelf: "stretch" }}
    />
  );
}
