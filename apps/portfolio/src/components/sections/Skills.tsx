import DynamicSection from "../common/DynamicSection";
import type { PortfolioSection } from "../../features/portfolio/portfolioTypes";

export default function Skills({ section }: { section: PortfolioSection }) {
  return <DynamicSection sectionId={section.id} title={section.title} subtitle={section.subtitle} description={section.description} layout={section.layout} columns={section.columns} cardVariant="skill" items={section.items} visibility={section.enabled} emptyMessage={section.emptyMessage} />;
}
