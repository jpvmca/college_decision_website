import dynamic from 'next/dynamic';
import type { ComponentType } from 'react';

/** Props every tool engine receives. `config` is the public part of the tool's config (internal keys are stripped by the backend). */
export type ToolEngineProps = {
  config: Record<string, unknown> | null;
  toolName: string;
  exam?: { id: number; slug: string; name: string } | null;
  publishedExams?: Array<{ id: number; title: string; shortDescription: string | null; fullPath: string; image?: { src: string; srcSet?: string } | null }>;
  initialCombos?: Array<Record<string, unknown>>;
};

/**
 * engine_key -> lazily loaded client component. next/dynamic keeps each engine in its own JS chunk (loaded only on pages that use it),
 * while it is still rendered on the server so its first result is in the HTML. Only engines that exist are listed: any other
 * engine_key gets the "coming soon" placeholder (components/tools/ToolComingSoon.tsx) and the rest of the page still renders.
 */
const ENGINES: Record<string, ComponentType<ToolEngineProps>> = {
  emi_calculator: dynamic(() => import('../../components/tools/EmiCalculator')),
  college_predictor: dynamic(() => import('../../components/tools/CollegePredictor'))
};

export function toolEngine(engineKey: string | null | undefined): ComponentType<ToolEngineProps> | null {
  return engineKey && Object.prototype.hasOwnProperty.call(ENGINES, engineKey) ? ENGINES[engineKey] : null;
}
