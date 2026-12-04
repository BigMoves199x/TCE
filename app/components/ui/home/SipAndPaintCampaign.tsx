
import { prisma } from "@/lib/prisma";
import SipAndPaintCampaignClient from "./SipAndPaintCampaignClient";

export default async function SipAndPaintCampaign() {
  try {
    const products = await prisma.product.findMany({
      where: {
        status: "PUBLISHED",
        category: "SIP_AND_PAINT",
      },
      orderBy: [
        { featured: "desc" },
        { createdAt: "desc" },
      ],
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        price: true,
        category: true,
        imageUrl: true,
        images: true,
        stock: true,
        featured: true,
      },
      take: 4,
    });

    return <SipAndPaintCampaignClient products={products} />;
  } catch (error) {
    console.error("[SIP_AND_PAINT_DATABASE_ERROR]", error);

    return (
      <SipAndPaintCampaignClient
        products={[]}
       
      />
    );
  }
}
