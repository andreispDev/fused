import { Input, type InputProps } from "@chakra-ui/react";
import { forwardRef } from "react";

/** A one-line Saas UI text box, for fields that lay out their own label. */
export const TextInput = forwardRef<HTMLInputElement, InputProps>(function TextInput(props, ref) {
  return <Input ref={ref} size="sm" bg="bg.panel" {...props} />;
});
