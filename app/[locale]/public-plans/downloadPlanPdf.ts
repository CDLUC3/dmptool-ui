// Download a public plan's narrative as a PDF, the same way the plan's landing page does
// (app/(embed)/[locale]/dmps/[...slug]/page.tsx): ask /api/download-narrative for the PDF, then save it.

/**
 * The URL of a plan's PDF, with the same options the landing page uses
 *
 * @param shortDoi the plan's DOI without the resolver prefix, e.g. 10.48321/D1ABC123
 */
export const planPdfDownloadUrl = (shortDoi: string) => {
  const params = new URLSearchParams({
    dmpId: shortDoi,
    format: "pdf",
    includeCoverPage: "true",
    includeSectionHeadings: "true",
    includeQuestionText: "true",
  });
  return `/api/download-narrative?${params.toString()}`;
};

/**
 * Fetch a plan's PDF and save it as `<fileName>.pdf`. The request asks for a PDF in its Accept header,
 * because /api/download-narrative passes that header on to the narrative service.
 *
 * @param shortDoi the plan's DOI without the resolver prefix
 * @param fileName the name to save the file as, without the .pdf extension
 * @throws Error when the PDF can't be fetched
 */
export const downloadPlanPdf = async (shortDoi: string, fileName: string): Promise<void> => {
  const response = await fetch(planPdfDownloadUrl(shortDoi), {
    headers: { Accept: "application/pdf" },
  });
  if (!response.ok) {
    throw new Error(`Failed to download the plan PDF (status ${response.status})`);
  }

  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${fileName}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
};
