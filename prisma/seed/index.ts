import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../app/generated/prisma/client";
import { CATALOGUE_CATEGORIES, LEGACY_CATEGORY_MAP, type CatalogueCategory } from "./categories";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not configured.");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

function slugify(value: string): string {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

async function seedCategories(categories: CatalogueCategory[], parentId: string | null = null, parentSlug = "") {
  for (const [index, category] of categories.entries()) {
    const slug = [parentSlug, slugify(category.name)].filter(Boolean).join("-");

    const savedCategory = await prisma.category.upsert({
      where: { slug },
      update: {},
      create: {
        name: category.name,
        slug,
        parentId,
        sortOrder: index,
        isActive: true,
        ...(category.accent ? { accent: category.accent } : {}),
      },
    });

    if (savedCategory.parentId !== parentId) {
      throw new Error(`Category hierarchy conflict: ${slug}`);
    }

    console.log(`CATEGORY: ${savedCategory.slug}`);

    if (category.children?.length) {
      await seedCategories(category.children, savedCategory.id, slug);
    }
  }
}

async function migrateExistingProducts() {
  const mappings = await Promise.all(
    Object.entries(LEGACY_CATEGORY_MAP).map(async ([legacyCategory, slug]) => {
      const category = await prisma.category.findUniqueOrThrow({
        where: { slug },
        select: { id: true },
      });

      return { legacyCategory, categoryId: category.id };
    }),
  );

  const results = await prisma.$transaction(
    mappings.map(({ legacyCategory, categoryId }) =>
      prisma.product.updateMany({
        where: { category: legacyCategory, categoryId: null },
        data: { categoryId },
      }),
    ),
  );

  results.forEach((result, index) => {
    console.log(`${mappings[index].legacyCategory}: ${result.count} products linked`);
  });

  const unassigned = await prisma.product.count({
    where: { categoryId: null },
  });

  console.log(`Unassigned products: ${unassigned}`);
}

async function main() {
  console.log("Starting TCE catalogue setup...");

  await seedCategories(CATALOGUE_CATEGORIES);
  await migrateExistingProducts();

  const [categories, products] = await Promise.all([
    prisma.category.count(),
    prisma.product.count(),
  ]);

  console.log("\nTCE CATALOGUE SETUP COMPLETE");
  console.log(`Total categories: ${categories}`);
  console.log(`Total products: ${products}`);
}

main()
  .catch((error) => {
    console.error("TCE SEED ERROR:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });