"use client";

import { createTheme } from "@mui/material/styles";
import { heIL } from "@mui/material/locale";

const dotGrid = `radial-gradient(circle, rgba(139,124,96,0.16) 1px, transparent 1px)`;

const theme = createTheme(
  {
    direction: "rtl",
    palette: {
      mode: "light",
      background: {
        default: "#FAF5EC",
        paper: "#FFFFFF",
      },
      primary: {
        main: "#3D5A68",
        contrastText: "#FFFFFF",
      },
      secondary: {
        main: "#D2A24C",
        contrastText: "#3D362C",
      },
      divider: "#E0D5C2",
      text: {
        primary: "#3D362C",
        secondary: "#6B6152",
      },
    },
    shape: {
      borderRadius: 12,
    },
    typography: {
      fontFamily: "var(--font-body), Rubik, Arial, sans-serif",
      h4: {
        fontFamily: "var(--font-heading), 'Frank Ruhl Libre', serif",
        fontWeight: 600,
      },
      h6: {
        fontFamily: "var(--font-heading), 'Frank Ruhl Libre', serif",
        fontWeight: 600,
      },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: {
            backgroundColor: "#FAF5EC",
            backgroundImage: dotGrid,
            backgroundSize: "22px 22px",
          },
        },
      },
      MuiCard: {
        styleOverrides: {
          root: {
            borderColor: "#E8DFD0",
            boxShadow: "0 2px 12px rgba(120,100,70,0.08)",
          },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: {
            borderRadius: 999,
            textTransform: "none",
            fontWeight: 600,
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: {
            fontWeight: 500,
          },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: 10,
            backgroundColor: "#FFFFFF",
          },
        },
      },
      MuiToggleButton: {
        styleOverrides: {
          root: {
            textTransform: "none",
            borderRadius: 999,
          },
        },
      },
      MuiToggleButtonGroup: {
        styleOverrides: {
          root: {
            backgroundColor: "#FFFFFF",
          },
        },
      },
    },
  },
  heIL
);

export default theme;
