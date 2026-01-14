export type ScenarioText = {
  id: string;
  content: string;
  isSensitive: boolean;
};

export type Scenario = {
  id: string;
  title: string;
  text: ScenarioText[];
  saferRewrite: string;
  patronScript: string;
  checklist: string[];
};

export function getSensitiveIds(scenario: Scenario) {
  return scenario.text.filter((chunk) => chunk.isSensitive).map((chunk) => chunk.id);
}

export function isScenarioComplete(selected: Set<string>, scenario: Scenario) {
  const required = getSensitiveIds(scenario);
  return required.every((id) => selected.has(id));
}
