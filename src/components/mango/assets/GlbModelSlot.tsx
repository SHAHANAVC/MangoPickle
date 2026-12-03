import { Component, Suspense, type ReactNode } from "react";

interface BoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface BoundaryState {
  hasError: boolean;
}

/**
 * Isolates GLB loading failures so a missing/corrupt external model file
 * safely falls back to the deterministic procedural placeholder without breaking R3F.
 */
class ModelErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  override state: BoundaryState = { hasError: false };

  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(error: unknown) {
    console.warn("[Aamrasa 3D] Falling back to procedural asset:", error);
  }

  override render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

export interface ModelSlotProps {
  source: "procedural" | "glb";
  procedural: ReactNode;
  glb: ReactNode;
}

/**
 * Swaps cleanly between procedural placeholders and `.glb` models based on
 * `ASSET_MANIFEST` while keeping a single Suspense + ErrorBoundary wrapper.
 */
export function ModelSlot({ source, procedural, glb }: ModelSlotProps) {
  if (source === "procedural") {
    return <>{procedural}</>;
  }
  return (
    <ModelErrorBoundary fallback={procedural}>
      <Suspense fallback={procedural}>{glb}</Suspense>
    </ModelErrorBoundary>
  );
}
