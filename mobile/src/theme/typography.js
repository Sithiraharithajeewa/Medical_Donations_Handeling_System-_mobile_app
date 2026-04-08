export const fontFamily = {
  heading: 'Sora_700Bold',
  headingStrong: 'Sora_800ExtraBold',
  headingMedium: 'Sora_600SemiBold',
  body: 'PlusJakartaSans_500Medium',
  bodyStrong: 'PlusJakartaSans_700Bold',
  bodyMedium: 'PlusJakartaSans_600SemiBold',
};

export const typography = {
  display: {
    fontFamily: fontFamily.headingStrong,
    fontSize: 38,
    lineHeight: 44,
    letterSpacing: -1.4,
  },
  hero: {
    fontFamily: fontFamily.headingStrong,
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -1.2,
  },
  h1: {
    fontFamily: fontFamily.heading,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.9,
  },
  h2: {
    fontFamily: fontFamily.heading,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.6,
  },
  h3: {
    fontFamily: fontFamily.headingMedium,
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: -0.3,
  },
  sectionTitle: {
    fontFamily: fontFamily.headingMedium,
    fontSize: 17,
    lineHeight: 23,
    letterSpacing: -0.2,
  },
  cardTitle: {
    fontFamily: fontFamily.headingMedium,
    fontSize: 16,
    lineHeight: 22,
    letterSpacing: -0.2,
  },
  body: {
    fontFamily: fontFamily.body,
    fontSize: 15,
    lineHeight: 22,
  },
  bodyStrong: {
    fontFamily: fontFamily.bodyStrong,
    fontSize: 15,
    lineHeight: 22,
  },
  caption: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 12,
    lineHeight: 18,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  small: {
    fontFamily: fontFamily.body,
    fontSize: 13,
    lineHeight: 18,
  },
  bodySmall: {
    fontFamily: fontFamily.body,
    fontSize: 14,
    lineHeight: 20,
  },
  badge: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.4,
  },
  button: {
    fontFamily: fontFamily.bodyStrong,
    fontSize: 15,
    lineHeight: 18,
    letterSpacing: 0.1,
  },
};

export const typographyUsage = {
  display: 'Hero entry moments and premium role headers',
  h1: 'Primary screen titles',
  h2: 'Section-leading callouts and major card headers',
  h3: 'Card headings and modal headers',
  sectionTitle: 'SectionHeader titles',
  cardTitle: 'MetricCard, list row, notification titles',
  body: 'Default descriptive text and form helper text',
  bodySmall: 'Dense secondary descriptions',
  small: 'Metadata rows and timestamps',
  caption: 'Eyebrows and uppercase labels',
  badge: 'Badge labels and compact status chips',
  button: 'Button labels',
};
