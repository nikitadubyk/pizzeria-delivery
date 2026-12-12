import { pizzeriaPalette } from "../components/theme";

const logo = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 112 112">
  <rect width="112" height="112" fill="${pizzeriaPalette.brand[5]}"/>
  <path d="M22 79V33L50 79V33M65 79V33H78A12 12 0 0 1 78 57H65" stroke="${pizzeriaPalette.white}" stroke-width="8" stroke-linejoin="round" fill="none"/>
</svg>`;

export const exampleLogo = `data:image/svg+xml,${encodeURIComponent(logo)}`;
