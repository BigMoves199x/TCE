type ProductAttribute = {
  name: string;
  value: string;
  unit?: string | null;
};

type ProductSpecificationsProps = {
  attributes: ProductAttribute[];
};

export default function ProductSpecifications({
  attributes,
}: ProductSpecificationsProps) {
  if (attributes.length === 0) {
    return null;
  }

  return (
    <section className="mt-8 overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.025]">
      <div className="border-b border-white/[0.08] px-5 py-5">
        <h2 className="text-sm font-semibold text-white">
          Product specifications
        </h2>
      </div>

      <dl className="divide-y divide-white/[0.06]">
        {attributes.map((attribute, index) => (
          <div
            key={`${attribute.name}-${attribute.value}-${index}`}
            className="grid grid-cols-2 gap-4 px-5 py-3.5 text-sm"
          >
            <dt className="text-white/45">
              {attribute.name}
            </dt>

            <dd className="break-words font-medium text-white/80">
              {attribute.value}
              {attribute.unit ? ` ${attribute.unit}` : ""}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}