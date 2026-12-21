export type CatalogueCategory = {
  name: string;
  accent?: string;
  children?: CatalogueCategory[];
};

function group(name: string, items: string[]): CatalogueCategory {
  return { name, children: items.map((name) => ({ name })) };
}

export const CATALOGUE_CATEGORIES: CatalogueCategory[] = [
  {
    name: "Art Supplies",
    accent: "#03CEA4",
    children: [
      group("Paints", ["Acrylic Paint", "Oil Paint", "Watercolour", "Gouache", "Poster Paint", "Fabric Paint"]),
      group("Brushes", ["Flat Brushes", "Round Brushes", "Fan Brushes", "Filbert Brushes", "Angular Brushes", "Wash Brushes", "Brush Sets"]),
      group("Drawing & Sketching", ["Graphite Pencils", "Charcoal", "Pastels", "Coloured Pencils", "Markers", "Drawing Pens"]),
      group("Canvas & Surfaces", ["Stretched Canvas", "Canvas Boards", "Canvas Rolls", "Painting Paper", "Sketchbooks"]),
      group("Mediums & Finishes", ["Gesso", "Acrylic Mediums", "Varnishes", "Texture Paste"]),
      group("Easels & Accessories", ["Table Easels", "Studio Easels", "Palettes", "Palette Knives", "Brush Holders"]),
    ],
  },
  {
    name: "Craft Supplies",
    accent: "#EAC435",
    children: [
      group("Modelling Materials", ["Modelling Clay", "Modelling Tools"]),
      group("Adhesives", ["Glue", "Glue Guns", "Craft Tape"]),
      group("Decorative Materials", ["Beads", "Glitter", "Ribbons", "Craft Paper"]),
      group("Craft Tools", ["Scissors", "Cutters", "Punches"]),
    ],
  },
  {
    name: "School & Stationery",
    accent: "#CA1551",
    children: [
      group("Writing Instruments", ["Pens", "Pencils", "Highlighters"]),
      group("Books & Paper", ["Notebooks", "Exercise Books", "Drawing Books"]),
      group("School Essentials", ["Rulers", "Geometry Sets", "Erasers", "Sharpeners"]),
      group("Cases & Organizers", ["Pencil Cases", "Stationery Sets"]),
    ],
  },
  {
    name: "Office Supplies",
    accent: "#07111F",
    children: [
      group("Desk Accessories", ["Organizers", "Staplers", "Paper Clips"]),
      group("Filing & Storage", ["Folders", "Files", "Document Holders"]),
      group("Office Paper", ["Printing Paper", "Sticky Notes"]),
      group("Office Writing", ["Pens", "Markers"]),
    ],
  },
  {
    name: "Kids & Learning",
    accent: "#FB4D3D",
    children: [
      group("Kids Art", ["Crayons", "Washable Paints", "Colouring Sets"]),
      group("Learning Materials", ["Educational Cards", "Activity Books"]),
      group("Creative Activities", ["Craft Sets", "Modelling Sets"]),
    ],
  },
  {
    name: "Creative Kits",
    accent: "#FB4D3D",
    children: [
      group("Sip & Paint", ["Lagos Collection", "Lifestyle Collection", "Culture Collection", "Abstract Collection"]),
      group("Painting Kits", ["Beginner Kits", "Artist Sets"]),
      group("DIY Kits", ["Craft Kits", "Creative Activity Kits"]),
    ],
  },
  {
    name: "Artworks",
    accent: "#EAC435",
    children: [
      group("Original Art", ["Acrylic Paintings", "Mixed Media", "Abstract Art"]),
      group("Art Prints", ["Limited Edition Prints", "Decorative Prints"]),
      group("Custom Pieces", ["Commissioned Artwork", "Customized Fashion"]),
    ],
  },
  {
    name: "Merchandise & Creative Play",
    accent: "#03CEA4",
    children: [
      group("Merchandise", ["Apparel", "Tote Bags", "Accessories"]),
      group("Creative Play", ["Card Games", "Creative Prompts"]),
      group("Limited Drops", ["Special Collections"]),
    ],
  },
];

export const LEGACY_CATEGORY_MAP: Record<string, string> = {
  ARTWORKS: "artworks",
  ART_SUPPLIES: "art-supplies",
  CUSTOM_PIECES: "artworks-custom-pieces",
  MERCHANDISE: "merchandise-creative-play-merchandise",
  CREATIVE_PLAY: "merchandise-creative-play-creative-play",
  SIP_AND_PAINT: "creative-kits-sip-paint",
};