import { TrainFront } from "lucide-react";

/** The app's mark: lucide's TrainFront on a black rounded square (as in the app icon). */
export function Logo({ size }: { size: number }) {
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.23,
        background: "#111",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        boxShadow: "0 18px 40px -12px rgba(0,0,0,.45)",
      }}
    >
      <TrainFront color="#fff" size={size * 0.56} strokeWidth={1.9} />
    </div>
  );
}
