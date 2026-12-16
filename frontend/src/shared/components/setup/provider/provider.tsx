import { ChakraProvider } from "@chakra-ui/react";
import type { ReactNode } from "react";
import { system } from "../system";

type Props = { children: ReactNode };

/** Saas UI / Chakra, with the app's grayscale theme. */
export function UiProvider({ children }: Props) {
  return <ChakraProvider value={system}>{children}</ChakraProvider>;
}
