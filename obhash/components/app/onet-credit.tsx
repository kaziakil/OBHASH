/** The credit the O*NET licence (CC BY 4.0) requires wherever role data is shown. */
export function OnetCredit({ className }: { className?: string }) {
  return (
    <p className={className ?? "mt-6 text-xs text-muted-foreground"}>
      This page includes information from the{" "}
      <a href="https://www.onetcenter.org/database.html" target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">O*NET 31.1 Database</a>{" "}
      by the U.S. Department of Labor, Employment and Training Administration (USDOL/ETA). Used under the{" "}
      <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">CC BY 4.0</a>{" "}
      license. O*NET® is a trademark of USDOL/ETA. OBHASH has modified all or some of this information. USDOL/ETA has not approved, endorsed, or tested these modifications.
    </p>
  );
}
