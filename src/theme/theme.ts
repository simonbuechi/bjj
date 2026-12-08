import { createTheme, type PaletteMode } from '@mui/material/styles';

// ==========================================
// MATERIAL 3 EXPRESSIVE DESIGN TOKENS
// Derived from BJJ Amigo's signature plum (#9123A6) -> crimson (#D7195F) gradient
// ==========================================

export const BRAND_COLORS = {
    plum: '#9123A6',
    magenta: '#B51E82',
    crimson: '#D7195F',
} as const;

export const BRAND_GRADIENTS = {
    primary: 'linear-gradient(135deg, #9123A6 0%, #D7195F 100%)',
    primaryHover: 'linear-gradient(135deg, #9E2BB3 0%, #E02468 100%)',
    primarySoftLight: 'linear-gradient(135deg, rgba(145, 35, 166, 0.08) 0%, rgba(215, 25, 95, 0.08) 100%)',
    primarySoftDark: 'linear-gradient(135deg, rgba(145, 35, 166, 0.18) 0%, rgba(215, 25, 95, 0.16) 100%)',
    mutedCardLight: 'linear-gradient(135deg, #E8DCEB 0%, #F0DCE4 100%)',
    mutedCardDark: 'linear-gradient(135deg, #2B1F31 0%, #341E2B 100%)',
    heroGlowLight: 'radial-gradient(ellipse 75% 50% at 15% 0%, rgba(145, 35, 166, 0.06) 0%, rgba(215, 25, 95, 0.035) 45%, transparent 75%)',
    heroGlowDark: 'radial-gradient(ellipse 75% 50% at 15% 0%, rgba(145, 35, 166, 0.14) 0%, rgba(215, 25, 95, 0.09) 45%, transparent 75%)',
    borderLight: 'linear-gradient(135deg, rgba(145, 35, 166, 0.28) 0%, rgba(215, 25, 95, 0.28) 100%)',
    borderDark: 'linear-gradient(135deg, rgba(230, 153, 255, 0.28) 0%, rgba(255, 133, 166, 0.28) 100%)',
} as const;

export const M3_SURFACES = {
    light: {
        surface: '#FCF8FC',
        surfaceDim: '#DED6E0',
        surfaceContainerLowest: '#FFFFFF',
        surfaceContainerLow: '#F7F1F8',
        surfaceContainer: '#F1E9F3',
        surfaceContainerHigh: '#EBE1ED',
        surfaceContainerHighest: '#E4D8E7',
        primary: '#9123A6',
        onPrimary: '#FFFFFF',
        primaryContainer: '#F8D8FF',
        onPrimaryContainer: '#330041',
        secondary: '#D7195F',
        onSecondary: '#FFFFFF',
        secondaryContainer: '#FFD9E2',
        onSecondaryContainer: '#3E001A',
        tertiary: '#6E4F7D',
        tertiaryContainer: '#F2DAFF',
        onSurface: '#1E1A20',
        onSurfaceVariant: '#4E4452',
        outline: '#807384',
        outlineVariant: '#D2C2D5',
        scrim: 'rgba(30, 26, 32, 0.36)',
    },
    dark: {
        surface: '#141017',
        surfaceDim: '#141017',
        surfaceContainerLowest: '#0F0B12',
        surfaceContainerLow: '#1C1621',
        surfaceContainer: '#221B28',
        surfaceContainerHigh: '#2D2534',
        surfaceContainerHighest: '#382F40',
        primary: '#E699FF',
        onPrimary: '#4D0060',
        primaryContainer: '#6C137E',
        onPrimaryContainer: '#F8D8FF',
        secondary: '#FF85A6',
        onSecondary: '#5F002B',
        secondaryContainer: '#910D42',
        onSecondaryContainer: '#FFD9E2',
        tertiary: '#D9B9E8',
        tertiaryContainer: '#543963',
        onSurface: '#EAE0EC',
        onSurfaceVariant: '#CFC2D3',
        outline: '#998B9E',
        outlineVariant: '#4C4152',
        scrim: 'rgba(0, 0, 0, 0.6)',
    },
} as const;

export const M3_MOTION = {
    expressiveFast: '200ms cubic-bezier(0.2, 0, 0, 1)',
    expressiveDefault: '320ms cubic-bezier(0.2, 0, 0, 1)',
    expressiveSpring: '380ms cubic-bezier(0.34, 1.45, 0.64, 1)',
} as const;

declare module '@mui/material/styles' {
    interface Theme {
        m3: {
            surfaces: (typeof M3_SURFACES)['light'] | (typeof M3_SURFACES)['dark'];
            gradients: typeof BRAND_GRADIENTS;
            motion: typeof M3_MOTION;
        };
    }
    interface ThemeOptions {
        m3?: {
            surfaces: (typeof M3_SURFACES)['light'] | (typeof M3_SURFACES)['dark'];
            gradients: typeof BRAND_GRADIENTS;
            motion: typeof M3_MOTION;
        };
    }
}

export const getAppTheme = (mode: PaletteMode) => {
    const s = M3_SURFACES[mode];
    const isDark = mode === 'dark';

    return createTheme({
        m3: {
            surfaces: s,
            gradients: BRAND_GRADIENTS,
            motion: M3_MOTION,
        },
        palette: {
            mode,
            primary: {
                main: s.primary,
                light: isDark ? '#F3C6FF' : '#B547CA',
                dark: isDark ? '#C56CE8' : '#6A147B',
                contrastText: s.onPrimary,
            },
            secondary: {
                main: s.secondary,
                light: isDark ? '#FFB2C7' : '#EC4A84',
                dark: isDark ? '#E0527B' : '#A00E45',
                contrastText: s.onSecondary,
            },
            background: {
                default: s.surface,
                paper: s.surfaceContainerLow,
            },
            text: {
                primary: s.onSurface,
                secondary: s.onSurfaceVariant,
            },
            divider: s.outlineVariant,
            action: {
                hover: isDark ? 'rgba(230, 153, 255, 0.08)' : 'rgba(145, 35, 166, 0.06)',
                selected: isDark ? 'rgba(230, 153, 255, 0.14)' : 'rgba(145, 35, 166, 0.10)',
            },
        },
        shape: {
            borderRadius: 4,
        },
        typography: {
            fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
            h1: {
                fontFamily: '"Plus Jakarta Sans", "Inter", sans-serif',
                fontWeight: 700,
                letterSpacing: '-0.025em',
                fontSize: '1.65rem',
                lineHeight: 1.2,
            },
            h2: {
                fontFamily: '"Plus Jakarta Sans", "Inter", sans-serif',
                fontWeight: 700,
                letterSpacing: '-0.02em',
                fontSize: '1.4rem',
                lineHeight: 1.25,
            },
            h3: {
                fontFamily: '"Plus Jakarta Sans", "Inter", sans-serif',
                fontWeight: 600,
                letterSpacing: '-0.015em',
                fontSize: '1.2rem',
                lineHeight: 1.3,
            },
            h4: {
                fontFamily: '"Plus Jakarta Sans", "Inter", sans-serif',
                fontWeight: 600,
                letterSpacing: '-0.015em',
                fontSize: '1.25rem',
                lineHeight: 1.3,
            },
            h5: {
                fontFamily: '"Plus Jakarta Sans", "Inter", sans-serif',
                fontWeight: 600,
                letterSpacing: '-0.01em',
                fontSize: '1.05rem',
                lineHeight: 1.35,
            },
            h6: {
                fontFamily: '"Plus Jakarta Sans", "Inter", sans-serif',
                fontWeight: 600,
                letterSpacing: '-0.005em',
                fontSize: '0.95rem',
                lineHeight: 1.4,
            },
            subtitle1: {
                fontFamily: '"Plus Jakarta Sans", "Inter", sans-serif',
                fontWeight: 600,
                fontSize: '0.925rem',
            },
            subtitle2: {
                fontWeight: 600,
                fontSize: '0.78rem',
                letterSpacing: '0.015em',
            },
            body1: {
                fontSize: '0.885rem',
                lineHeight: 1.58,
            },
            body2: {
                fontSize: '0.815rem',
                lineHeight: 1.52,
            },
            button: {
                fontFamily: '"Plus Jakarta Sans", "Inter", sans-serif',
                fontWeight: 600,
                letterSpacing: '0.005em',
                textTransform: 'none',
            },
        },
        components: {
            MuiCssBaseline: {
                styleOverrides: {
                    body: {
                        backgroundColor: s.surface,
                        color: s.onSurface,
                        WebkitFontSmoothing: 'antialiased',
                        MozOsxFontSmoothing: 'grayscale',
                        overflowX: 'hidden',
                    },
                    '::selection': {
                        backgroundColor: isDark ? 'rgba(215, 25, 95, 0.35)' : 'rgba(145, 35, 166, 0.18)',
                        color: s.onSurface,
                    },
                },
            },
            MuiButton: {
                defaultProps: {
                    disableElevation: true,
                },
                styleOverrides: {
                    root: {
                        textTransform: 'none',
                        borderRadius: 9999,
                        fontWeight: 600,
                        fontSize: '0.85rem',
                        paddingInline: 18,
                        paddingBlock: 8,
                        transition: `transform ${M3_MOTION.expressiveFast}, background ${M3_MOTION.expressiveFast}, box-shadow ${M3_MOTION.expressiveFast}, border-color ${M3_MOTION.expressiveFast}`,
                        '&:active': {
                            transform: 'scale(0.98)',
                        },
                    },
                    sizeSmall: {
                        paddingInline: 14,
                        paddingBlock: 5,
                        fontSize: '0.79rem',
                    },
                    sizeLarge: {
                        paddingInline: 22,
                        paddingBlock: 10,
                        fontSize: '0.885rem',
                    },
                    containedPrimary: {
                        background: BRAND_GRADIENTS.primary,
                        color: '#FFFFFF',
                        boxShadow: isDark
                            ? '0 2px 10px -2px rgba(215, 25, 95, 0.24)'
                            : '0 2px 10px -2px rgba(145, 35, 166, 0.20)',
                        '&:hover': {
                            background: BRAND_GRADIENTS.primaryHover,
                            boxShadow: isDark
                                ? '0 4px 14px -2px rgba(215, 25, 95, 0.32)'
                                : '0 4px 14px -2px rgba(145, 35, 166, 0.26)',
                        },
                        '&.Mui-disabled': {
                            background: s.surfaceContainerHighest,
                            color: s.onSurfaceVariant,
                            opacity: 0.6,
                            boxShadow: 'none',
                        },
                    },
                    outlined: {
                        borderWidth: 1,
                        borderColor: s.outlineVariant,
                        '&:hover': {
                            borderWidth: 1,
                            borderColor: s.primary,
                            backgroundColor: isDark
                                ? 'rgba(230, 153, 255, 0.06)'
                                : 'rgba(145, 35, 166, 0.05)',
                        },
                    },
                    text: {
                        '&:hover': {
                            backgroundColor: isDark
                                ? 'rgba(230, 153, 255, 0.08)'
                                : 'rgba(145, 35, 166, 0.06)',
                        },
                    },
                },
            },
            MuiIconButton: {
                styleOverrides: {
                    root: {
                        borderRadius: 9999,
                        transition: `background-color ${M3_MOTION.expressiveFast}, transform ${M3_MOTION.expressiveFast}`,
                        '&:active': {
                            transform: 'scale(0.94)',
                        },
                    },
                },
            },
            MuiFab: {
                styleOverrides: {
                    primary: {
                        background: BRAND_GRADIENTS.primary,
                        color: '#FFFFFF',
                        borderRadius: 20,
                        boxShadow: isDark
                            ? '0 6px 20px rgba(215, 25, 95, 0.42)'
                            : '0 6px 18px rgba(145, 35, 166, 0.32)',
                        '&:hover': {
                            background: BRAND_GRADIENTS.primaryHover,
                        },
                    },
                },
            },
            MuiCard: {
                defaultProps: {
                    elevation: 0,
                },
                styleOverrides: {
                    root: {
                        borderRadius: 24,
                        backgroundColor: s.surfaceContainerLow,
                        backgroundImage: 'none',
                        border: `1px solid ${s.outlineVariant}`,
                        boxShadow: 'none',
                        transition: `transform ${M3_MOTION.expressiveDefault}, border-color ${M3_MOTION.expressiveFast}, box-shadow ${M3_MOTION.expressiveDefault}, background-color ${M3_MOTION.expressiveFast}`,
                    },
                },
            },
            MuiPaper: {
                styleOverrides: {
                    root: {
                        backgroundImage: 'none',
                    },
                    outlined: {
                        borderColor: s.outlineVariant,
                    },
                    elevation1: {
                        backgroundColor: s.surfaceContainerLow,
                        boxShadow: isDark ? '0 2px 10px rgba(0,0,0,0.35)' : '0 2px 12px rgba(30, 26, 32, 0.05)',
                    },
                    elevation2: {
                        backgroundColor: s.surfaceContainer,
                        boxShadow: isDark ? '0 4px 16px rgba(0,0,0,0.42)' : '0 4px 16px rgba(30, 26, 32, 0.07)',
                    },
                    elevation3: {
                        backgroundColor: s.surfaceContainerLow,
                        border: `1px solid ${s.outlineVariant}`,
                        boxShadow: isDark ? '0 6px 20px rgba(0,0,0,0.4)' : '0 4px 20px rgba(30, 26, 32, 0.06)',
                    },
                },
            },
            MuiChip: {
                styleOverrides: {
                    root: {
                        borderRadius: 9999,
                        fontWeight: 500,
                        fontSize: '0.78rem',
                        transition: `background-color ${M3_MOTION.expressiveFast}, border-color ${M3_MOTION.expressiveFast}`,
                    },
                    outlined: {
                        borderColor: s.outlineVariant,
                    },
                },
                variants: [
                    {
                        props: { variant: 'outlined', color: 'primary' },
                        style: {
                            backgroundColor: isDark ? 'rgba(230, 153, 255, 0.14)' : s.primaryContainer,
                            border: '1px solid transparent',
                            color: isDark ? s.onPrimaryContainer : s.onPrimaryContainer,
                            textTransform: 'capitalize',
                            fontWeight: 600,
                            fontSize: '0.75rem',
                            '& .MuiChip-label': {
                                paddingLeft: 12,
                                paddingRight: 12,
                            },
                        },
                    },
                    {
                        props: { variant: 'outlined', color: 'secondary' },
                        style: {
                            backgroundColor: isDark ? 'rgba(255, 133, 166, 0.16)' : s.secondaryContainer,
                            border: '1px solid transparent',
                            color: isDark ? s.onSecondaryContainer : s.onSecondaryContainer,
                            fontWeight: 600,
                            fontSize: '0.75rem',
                            '& .MuiChip-label': {
                                paddingLeft: 12,
                                paddingRight: 12,
                            },
                        },
                    },
                ],
            },
            MuiOutlinedInput: {
                styleOverrides: {
                    root: {
                        borderRadius: 16,
                        backgroundColor: s.surfaceContainerLowest,
                        transition: `border-color ${M3_MOTION.expressiveFast}, box-shadow ${M3_MOTION.expressiveFast}`,
                        '& .MuiOutlinedInput-notchedOutline': {
                            borderColor: s.outlineVariant,
                        },
                        '&:hover .MuiOutlinedInput-notchedOutline': {
                            borderColor: s.outline,
                        },
                        '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                            borderColor: s.primary,
                            borderWidth: 2,
                        },
                    },
                },
            },
            MuiDialog: {
                styleOverrides: {
                    paper: {
                        borderRadius: 28,
                        backgroundColor: s.surfaceContainerLow,
                        border: `1px solid ${s.outlineVariant}`,
                        boxShadow: isDark
                            ? '0 24px 48px rgba(0, 0, 0, 0.65)'
                            : '0 24px 48px rgba(30, 26, 32, 0.16)',
                    },
                },
            },
            MuiDialogTitle: {
                styleOverrides: {
                    root: {
                        fontFamily: '"Plus Jakarta Sans", "Inter", sans-serif',
                        fontWeight: 700,
                        fontSize: '1.3rem',
                        padding: '22px 24px 16px',
                    },
                },
            },
            MuiDialogActions: {
                styleOverrides: {
                    root: {
                        padding: '16px 24px 20px',
                        gap: 8,
                    },
                },
            },
            MuiToggleButtonGroup: {
                styleOverrides: {
                    root: {
                        borderRadius: 9999,
                        backgroundColor: s.surfaceContainer,
                        padding: 3,
                        border: `1px solid ${s.outlineVariant}`,
                    },
                    grouped: {
                        border: 0,
                        borderRadius: '9999px !important',
                        margin: 0,
                        '&.Mui-selected': {
                            background: BRAND_GRADIENTS.primary,
                            color: '#FFFFFF',
                            '&:hover': {
                                background: BRAND_GRADIENTS.primaryHover,
                            },
                        },
                    },
                },
            },
            MuiPaginationItem: {
                styleOverrides: {
                    root: {
                        borderRadius: 9999,
                        fontWeight: 600,
                        '&.Mui-selected': {
                            background: BRAND_GRADIENTS.primary,
                            color: '#FFFFFF',
                            '&:hover': {
                                background: BRAND_GRADIENTS.primaryHover,
                            },
                        },
                    },
                },
            },
            MuiAlert: {
                styleOverrides: {
                    root: {
                        borderRadius: 16,
                    },
                },
            },
            MuiAccordion: {
                styleOverrides: {
                    root: {
                        borderRadius: '20px !important',
                        backgroundColor: s.surfaceContainerLow,
                        border: `1px solid ${s.outlineVariant}`,
                        '&:before': {
                            display: 'none',
                        },
                    },
                },
            },
            MuiTooltip: {
                styleOverrides: {
                    tooltip: {
                        borderRadius: 10,
                        fontSize: '0.78rem',
                        fontWeight: 500,
                        padding: '6px 12px',
                        backgroundColor: isDark ? s.surfaceContainerHighest : s.onSurface,
                        color: isDark ? s.onSurface : s.surface,
                    },
                },
            },
            MuiSnackbarContent: {
                styleOverrides: {
                    root: {
                        borderRadius: 16,
                        backgroundColor: isDark ? s.surfaceContainerHighest : s.onSurface,
                        color: isDark ? s.onSurface : s.surface,
                    },
                },
            },
            MuiMenu: {
                styleOverrides: {
                    paper: {
                        borderRadius: 18,
                        backgroundColor: s.surfaceContainer,
                        border: `1px solid ${s.outlineVariant}`,
                        boxShadow: isDark
                            ? '0 12px 32px rgba(0,0,0,0.55)'
                            : '0 10px 28px rgba(30,26,32,0.12)',
                    },
                },
            },
        },
    });
};
