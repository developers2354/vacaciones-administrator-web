import { definePreset } from '@primeuix/themes';
import coltranePrime from 'coltrane-prime';

/**
 * Preset de PrimeNG "Marca Coppel": extiende coltrane-prime con los tokens
 * semánticos de la app (--app-*, ver styles/app-tokens.scss) para DatePicker,
 * Checkbox y Tag. Sustituye las sobrescrituras con ::ng-deep/!important que
 * cada pantalla hacía por su cuenta.
 */
export const appPreset = definePreset(coltranePrime, {
  components: {
    datepicker: {
      panel: {
        background: 'var(--app-surface)',
        borderColor: 'var(--app-border)',
        color: 'var(--app-text)',
        borderRadius: 'var(--app-radius-card)',
        shadow: 'var(--app-shadow-3)',
        padding: '0'
      },
      header: {
        background: 'var(--app-header-bg)',
        borderColor: 'var(--app-brand)',
        color: 'var(--app-on-header)',
        padding: '0.5rem 0.75rem'
      },
      title: {
        gap: '0.5rem',
        fontWeight: '600'
      },
      selectMonth: {
        hoverBackground: 'rgb(255 255 255 / 0.12)',
        color: 'var(--app-on-header)',
        hoverColor: 'var(--app-on-header)',
        padding: '0.25rem 0.5rem',
        borderRadius: 'var(--app-radius-control)'
      },
      selectYear: {
        hoverBackground: 'rgb(255 255 255 / 0.12)',
        color: 'var(--app-on-header)',
        hoverColor: 'var(--app-on-header)',
        padding: '0.25rem 0.5rem',
        borderRadius: 'var(--app-radius-control)'
      },
      group: {
        borderColor: 'var(--app-border)',
        gap: '0'
      },
      dayView: {
        margin: '0'
      },
      weekDay: {
        padding: '0.5rem 0.25rem',
        fontWeight: '600',
        color: 'var(--app-text-muted)'
      },
      date: {
        hoverBackground: 'var(--app-accent-soft)',
        selectedBackground: 'var(--app-accent)',
        rangeSelectedBackground: 'var(--app-accent-muted)',
        color: 'var(--app-text)',
        hoverColor: 'var(--app-accent)',
        selectedColor: 'var(--app-on-accent)',
        rangeSelectedColor: 'var(--app-text)',
        width: '2.5em',
        height: '2.5em',
        borderRadius: 'var(--app-radius-control)',
        padding: '0.125rem',
        focusRing: {
          width: '2px',
          style: 'solid',
          color: 'var(--app-focus-ring)',
          offset: '1px',
          shadow: 'none'
        }
      },
      buttonbar: {
        padding: '0.5rem 0.75rem',
        borderColor: 'var(--app-border)'
      },
      colorScheme: {
        light: {
          dropdown: {
            background: 'var(--app-surface)',
            hoverBackground: 'var(--app-surface-hover)',
            activeBackground: 'var(--app-accent-soft)',
            color: 'var(--app-text-muted)',
            hoverColor: 'var(--app-text)',
            activeColor: 'var(--app-accent)'
          },
          today: {
            background: 'transparent',
            color: 'var(--app-text)'
          }
        },
        dark: {
          dropdown: {
            background: 'var(--app-surface)',
            hoverBackground: 'var(--app-surface-hover)',
            activeBackground: 'var(--app-accent-soft)',
            color: 'var(--app-text-muted)',
            hoverColor: 'var(--app-text)',
            activeColor: 'var(--app-accent)'
          },
          today: {
            background: 'transparent',
            color: 'var(--app-text)'
          }
        }
      }
    },

    // Diálogos (app-popup, p-dialog, p-confirmDialog, DialogService). La cabecera
    // navy + subrayado amarillo se completa en styles/primeng-overrides.scss.
    dialog: {
      root: {
        background: 'var(--app-surface)',
        borderColor: 'var(--app-border)',
        color: 'var(--app-text-body)',
        borderRadius: 'var(--app-radius-card)',
        shadow: 'var(--app-shadow-3)'
      },
      header: {
        padding: '1rem 1.5rem',
        gap: '0.75rem'
      },
      title: {
        fontSize: '1.125rem',
        fontWeight: '600'
      },
      content: {
        padding: '1.25rem 1.5rem'
      },
      footer: {
        padding: '1rem 1.5rem',
        gap: '0.75rem'
      }
    },

    confirmdialog: {
      icon: {
        size: '1.75rem',
        color: 'var(--app-warning-fg)'
      },
      content: {
        gap: '1rem'
      }
    },

    checkbox: {
      root: {
        borderRadius: '4px',
        checkedBackground: 'var(--app-accent)',
        checkedHoverBackground: 'var(--app-accent-hover)',
        borderColor: 'var(--app-border-strong)',
        hoverBorderColor: 'var(--app-accent)',
        checkedBorderColor: 'var(--app-accent)',
        checkedHoverBorderColor: 'var(--app-accent-hover)',
        checkedFocusBorderColor: 'var(--app-accent)',
        focusRing: {
          width: '2px',
          style: 'solid',
          color: 'var(--app-focus-ring)',
          offset: '2px',
          shadow: 'none'
        }
      },
      icon: {
        checkedColor: 'var(--app-on-accent)',
        checkedHoverColor: 'var(--app-on-accent)'
      }
    },

    tag: {
      root: {
        fontSize: '0.8125rem',
        fontWeight: '600',
        padding: '0.125rem 0.625rem',
        gap: '0.375rem',
        borderRadius: 'var(--app-radius-pill)',
        roundedBorderRadius: 'var(--app-radius-pill)'
      },
      colorScheme: {
        light: {
          primary: { background: 'var(--app-accent-soft)', color: 'var(--app-accent)' },
          secondary: { background: 'var(--app-neutral-bg)', color: 'var(--app-neutral-fg)' },
          success: { background: 'var(--app-success-bg)', color: 'var(--app-success-fg)' },
          info: { background: 'var(--app-info-bg)', color: 'var(--app-info-fg)' },
          warn: { background: 'var(--app-warning-bg)', color: 'var(--app-warning-fg)' },
          danger: { background: 'var(--app-danger-bg)', color: 'var(--app-danger-fg)' },
          contrast: { background: 'var(--app-navy)', color: 'var(--app-on-header)' }
        },
        dark: {
          primary: { background: 'var(--app-accent-soft)', color: 'var(--app-accent)' },
          secondary: { background: 'var(--app-neutral-bg)', color: 'var(--app-neutral-fg)' },
          success: { background: 'var(--app-success-bg)', color: 'var(--app-success-fg)' },
          info: { background: 'var(--app-info-bg)', color: 'var(--app-info-fg)' },
          warn: { background: 'var(--app-warning-bg)', color: 'var(--app-warning-fg)' },
          danger: { background: 'var(--app-danger-bg)', color: 'var(--app-danger-fg)' },
          contrast: { background: 'var(--app-navy)', color: 'var(--app-on-header)' }
        }
      }
    }
  }
});
