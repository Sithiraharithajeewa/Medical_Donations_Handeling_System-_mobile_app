import { useEffect } from 'react';
import { Platform } from 'react-native';

const STYLE_ID = 'helio-web-input-style-reset';
const RESET_CSS = `
  input,
  textarea {
    background: transparent !important;
    background-color: transparent !important;
    background-image: none !important;
    border: 0 !important;
    box-shadow: none !important;
    outline: none !important;
    -webkit-appearance: none !important;
    appearance: none !important;
  }

  input::-ms-clear,
  input::-ms-reveal {
    display: none !important;
  }

  input:-webkit-autofill,
  input:-webkit-autofill:hover,
  input:-webkit-autofill:focus,
  textarea:-webkit-autofill,
  textarea:-webkit-autofill:hover,
  textarea:-webkit-autofill:focus {
    -webkit-text-fill-color: inherit !important;
    caret-color: inherit !important;
    -webkit-box-shadow: 0 0 0 1000px transparent inset !important;
    box-shadow: 0 0 0 1000px transparent inset !important;
    transition: background-color 999999s ease-in-out 0s !important;
  }
`;

export default function WebInputStyleReset() {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') {
      return undefined;
    }

    let styleElement = document.getElementById(STYLE_ID);
    let created = false;

    if (!styleElement) {
      styleElement = document.createElement('style');
      styleElement.id = STYLE_ID;
      styleElement.appendChild(document.createTextNode(RESET_CSS));
      document.head.appendChild(styleElement);
      created = true;
    }

    return () => {
      if (created && styleElement?.parentNode) {
        styleElement.parentNode.removeChild(styleElement);
      }
    };
  }, []);

  return null;
}
