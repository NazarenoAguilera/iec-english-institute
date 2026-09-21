// Next.js trae su propia copia de picomatch sin tipos. La usamos para verificar, igual que Next,
// qué archivos alcanzan las exclusiones de src/lib/traceExcludes.ts.
declare module "next/dist/compiled/picomatch" {
  type Matcher = (input: string) => boolean;
  interface Options {
    dot?: boolean;
    contains?: boolean;
  }
  const picomatch: (glob: string | string[], options?: Options) => Matcher;
  export default picomatch;
}
