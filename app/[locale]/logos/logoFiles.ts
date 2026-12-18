export type LogoOrientation = "landscape" | "portrait";
export type LogoFormat = "SVG" | "PNG" | "PDF";

export interface LogoVariant {
  /** Key of the variant's label in LogosPage.orientations.<orientation>.variants */
  id: string;
  /** White logos need a dark background to be visible */
  isLight: boolean;
  /** Paths in the CDN assets folder. File names match the old site's files, typos included */
  files: Record<LogoFormat, string>;
}

const files = (orientation: LogoOrientation, name: string, svgName = name): Record<LogoFormat, string> => ({
  SVG: `logos/${orientation}/${svgName}.svg`,
  PNG: `logos/${orientation}/${name}.png`,
  PDF: `logos/${orientation}/${name}.pdf`,
});

export const logoFormats: LogoFormat[] = ["SVG", "PNG", "PDF"];

export const logoVariants: Record<LogoOrientation, LogoVariant[]> = {
  landscape: [
    { id: "blue", isLight: false, files: files("landscape", "DMP_Tool") },
    { id: "white", isLight: true, files: files("landscape", "DMP_Tool_White") },
    { id: "black", isLight: false, files: files("landscape", "DMP_Tool_Black") },
    { id: "blueTagline", isLight: false, files: files("landscape", "DMP_Tool_stapline", "DMP_Tool_strapline") },
    { id: "whiteTagline", isLight: true, files: files("landscape", "DMP_Tool_White_strapline") },
    { id: "blackTagline", isLight: false, files: files("landscape", "DMP_Tool_Black_strapline") },
  ],
  portrait: [
    { id: "blue", isLight: false, files: files("portrait", "DMP_Tool") },
    { id: "white", isLight: true, files: files("portrait", "DMP_Tool_White") },
    { id: "black", isLight: false, files: files("portrait", "DMP_Tool_Black") },
    { id: "blueTagline", isLight: false, files: files("portrait", "DMP_Tool_strapline") },
    { id: "whiteTagline", isLight: true, files: files("portrait", "DMP_Tool_White_Strapline") },
    { id: "blackTagline", isLight: false, files: files("portrait", "DMP_Tool_Black_strapline") },
  ],
};
