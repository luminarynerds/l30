// Type definitions for legal resource workflows and county data

export interface Step {
  id: string;
  title: string;
  description: string;
  completed?: boolean;
}

export interface Workflow {
  id: string;
  name: string;
  description: string;
  steps: Step[];
  estimatedTime: string;
}

export interface CountyRecords {
  name: string;
  state: string;
  courtPortalUrl: string;
  availableRecordTypes: string[];
  timeEstimate: string;
}

// County data with legal resources information
export const counties: CountyRecords[] = [
  {
    name: 'Alameda County',
    state: 'CA',
    courtPortalUrl: 'https://www.alamedacourts.org',
    availableRecordTypes: ['civil', 'criminal', 'family', 'probate'],
    timeEstimate: '5-10 business days',
  },
  {
    name: 'Los Angeles County',
    state: 'CA',
    courtPortalUrl: 'https://www.lacourt.org',
    availableRecordTypes: ['civil', 'criminal', 'family', 'probate'],
    timeEstimate: '7-14 business days',
  },
  {
    name: 'San Diego County',
    state: 'CA',
    courtPortalUrl: 'https://www.sdcourt.ca.gov',
    availableRecordTypes: ['civil', 'criminal', 'family', 'probate'],
    timeEstimate: '5-10 business days',
  },
  {
    name: 'Ontario',
    state: 'CA',
    courtPortalUrl: 'https://www.sbcourts.org',
    availableRecordTypes: ['civil', 'criminal', 'family'],
    timeEstimate: '7-14 business days',
  },
  {
    name: 'New York County',
    state: 'NY',
    courtPortalUrl: 'https://www.nycourts.gov',
    availableRecordTypes: ['civil', 'criminal', 'family', 'probate'],
    timeEstimate: '10-15 business days',
  },
  {
    name: 'Kings County',
    state: 'NY',
    courtPortalUrl: 'https://www.nycourts.gov/courts/criminal/kings',
    availableRecordTypes: ['civil', 'criminal', 'family'],
    timeEstimate: '10-15 business days',
  },
  {
    name: 'Harris County',
    state: 'TX',
    courtPortalUrl: 'https://www.harriscountytx.gov/courts',
    availableRecordTypes: ['civil', 'criminal', 'family', 'probate'],
    timeEstimate: '5-10 business days',
  },
  {
    name: 'Travis County',
    state: 'TX',
    courtPortalUrl: 'https://www.austintexas.gov/travis-county-courts',
    availableRecordTypes: ['civil', 'criminal', 'family'],
    timeEstimate: '5-10 business days',
  },
  {
    name: 'Miami-Dade County',
    state: 'FL',
    courtPortalUrl: 'https://www.miamidadecourts.gov',
    availableRecordTypes: ['civil', 'criminal', 'family', 'probate'],
    timeEstimate: '7-14 business days',
  },
  {
    name: 'Hillsborough County',
    state: 'FL',
    courtPortalUrl: 'https://www.hillsboroughcourts.org',
    availableRecordTypes: ['civil', 'criminal', 'family', 'probate'],
    timeEstimate: '7-14 business days',
  },
];
