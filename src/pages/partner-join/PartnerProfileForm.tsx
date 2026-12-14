.formShell {
  width: 100%;
  max-width: 640px;
  margin: 0 auto;
  color: #ffffff;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
  box-sizing: border-box;
  animation: pageFadeUp 0.55s cubic-bezier(0.16, 1, 0.3, 1) both;
}

@keyframes pageFadeUp {
  from {
    opacity: 0;
    transform: translateY(14px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.eyebrow {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 2.5px;
  text-transform: uppercase;
  color: #71717a;
  margin-bottom: 10px;
}

.title {
  font-size: 26px;
  font-weight: 300;
  letter-spacing: 0.6px;
  line-height: 1.25;
  margin: 0 0 10px;
  color: #ffffff;
}

.description {
  font-size: 13px;
  line-height: 1.65;
  color: #a1a1aa;
  margin: 0 0 32px;
}

.formStack {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.twoCols {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 24px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.label {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 1.6px;
  text-transform: uppercase;
  color: #71717a;
}

.input {
  width: 100%;
  background-color: transparent;
  border: none;
  border-bottom: 1px solid #27272a;
  padding: 10px 0;
  color: #ffffff;
  font-size: 13px;
  font-family: inherit;
  outline: none;
  border-radius: 0;
  box-sizing: border-box;
  transition: border-color 0.2s ease;
}

.input::placeholder {
  color: #52525b;
}

.input:focus {
  border-bottom-color: #ffffff;
}

.slugBox {
  font-size: 11px;
  font-family: monospace;
  color: #a1a1aa;
  background-color: #09090b;
  border: 1px solid #18181b;
  padding: 10px 12px;
  border-radius: 6px;
  overflow-wrap: anywhere;
}

.guidelinesBlock {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

/* Smooth expand & collapse (open and close both smooth) */
.guidelinesCollapse {
  display: grid;
  grid-template-rows: 0fr;
  opacity: 0;
  transform: translateY(-4px);
  transition:
    grid-template-rows 0.36s cubic-bezier(0.22, 1, 0.36, 1),
    opacity 0.28s ease,
    transform 0.36s cubic-bezier(0.22, 1, 0.36, 1);
}

.guidelinesCollapseOpen {
  grid-template-rows: 1fr;
  opacity: 1;
  transform: translateY(0);
}

.guidelinesCollapseInner {
  overflow: hidden;
  min-height: 0;
}

.guidelinesPanel {
  background-color: #09090b;
  border: 1px solid #1f1f23;
  border-radius: 8px;
  padding: 12px 14px;
}

.guidelinesHeading {
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 1.6px;
  color: #e4e4e7;
  margin-bottom: 6px;
}

.guidelinesList {
  margin: 0;
  padding-left: 16px;
  font-size: 11px;
  line-height: 1.6;
  color: #a1a1aa;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.termsRow {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.termsLabel {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  flex: 1;
}

.checkbox {
  width: 15px;
  height: 15px;
  accent-color: #ffffff;
  cursor: pointer;
  flex-shrink: 0;
}

.termsText {
  font-size: 12px;
  line-height: 1.5;
  color: #a1a1aa;
}

.guidelinesToggle {
  background: transparent;
  border: 1px solid #27272a;
  color: #d4d4d8;
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 1.4px;
  text-transform: uppercase;
  padding: 5px 9px;
  border-radius: 9999px;
  cursor: pointer;
  flex-shrink: 0;
  transition: border-color 0.2s ease, color 0.2s ease;
}

.guidelinesToggle:hover {
  border-color: #ffffff;
  color: #ffffff;
}

.submitGroup {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 4px;
}

.submitBtn {
  width: 100%;
  padding: 14px 20px;
  background-color: #ffffff;
  color: #000000;
  border: 1px solid #ffffff;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 2.2px;
  text-transform: uppercase;
  cursor: pointer;
  transition: opacity 0.2s ease, transform 0.15s ease;
}

.submitBtn:hover:not(:disabled) {
  opacity: 0.92;
}

.submitBtn:active:not(:disabled) {
  transform: scale(0.995);
}

.submitBtn:disabled {
  opacity: 0.28;
  cursor: not-allowed;
}

.errorBox {
  background-color: #140505;
  border: 1px solid #4c1414;
  color: #f87171;
  padding: 11px 14px;
  font-size: 11px;
  letter-spacing: 0.8px;
  text-transform: uppercase;
}

@media (max-width: 600px) {
  .twoCols {
    grid-template-columns: 1fr;
    gap: 20px;
  }

  .title {
    font-size: 22px;
  }
}
