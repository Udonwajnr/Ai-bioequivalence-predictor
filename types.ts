
export interface FormulationData {
  brandName: string;
  drugStrength: string;
  dosageForm: string;
  drugDiameter: number;
  thickness: number;
  hardness: number;
  friability: number;
  ph: number;
  disintegration: number;
  dissolution: number;
  percentageDrugRelease: number;
  drugReleaseTime: number;
}

export interface PredictionResult {
  likelihood: number;
  justification: string;
}

export type FormulationType = 'Reference' | 'Test';

export interface PredictionRecord {
    id: string;
    timestamp: string;
    referenceData: FormulationData;
    testData: FormulationData;
    result: PredictionResult;
}

export interface UserProfile {
    name: string;
    avatar: string; // URL or base64 string
}

export type Page = 'dashboard' | 'bioequivalence-forecast' | 'analytics' | 'settings' | 'shared';

export interface SharedData {
    reference: FormulationData;
    test: FormulationData;
    result: PredictionResult;
    timestamp: number;
}