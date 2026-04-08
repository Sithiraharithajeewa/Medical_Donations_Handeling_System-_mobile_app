import GlassCard from './GlassCard';
import SectionHeader from './SectionHeader';

export default function DashboardPanel({
  role = 'donor',
  title,
  description,
  children,
  style,
}) {
  return (
    <GlassCard
      role={role}
      glow={false}
      showHighlight={false}
      padding="sm"
      style={style}
    >
      {title || description ? (
        <SectionHeader
          title={title}
          description={description}
          variant="dashboard"
        />
      ) : null}
      {children}
    </GlassCard>
  );
}
