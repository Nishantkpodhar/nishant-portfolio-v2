import DynamicSection from "../common/DynamicSection";
import type { PortfolioSection } from "../../features/portfolio/portfolioTypes";

export default function Experience({ section }: { section: PortfolioSection }) {
  return <DynamicSection sectionId={section.id} title={section.title} subtitle={section.subtitle} description={section.description} layout={section.layout} columns={section.columns} cardVariant="experience" items={section.items} visibility={section.enabled} emptyMessage={section.emptyMessage} />;
}
