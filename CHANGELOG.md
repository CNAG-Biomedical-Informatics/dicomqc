# Changelog

## [0.3.0] - 2026-12-16

### Added

- Dataset comparison flags original patient IDs and accession numbers left in text fields.
- `--longitudinal` checks for changed visit intervals and split or merged studies and series.
- `--summary` exports counts without filenames or patient data.
- Desktop can compare repeat audits and install signed updates when enabled.

### Changed

- Desktop groups findings by issue. MultiQC charts show how many files are affected.

### Fixed

- The CLI returns exit code 2 if it reads no files.

## [0.2.0] - 2026-10-05

### Added

- Desktop application for macOS, Windows, and Linux, with portable `.dicomqc`
  projects, run history, report previews, and synthetic examples.
- Dataset comparison for file completeness and patient pseudonym consistency.
- YAML project policies, UID integrity checks, and scanner/private-tag inventory.
- Interactive offline HTML reports and MultiQC-compatible output.

### Changed

- Reorganized documentation around the Desktop application and the two audit types.
- Require pydicom 3.0 or newer.

### Fixed

- Run deletion on Python 3.10, preserving input files and linked directories.
- Preserve repeated metadata tags, use the correct patient-ID issuer, and fail
  safely on incomplete or unreadable metadata.

Comparisons check metadata and file pairing, not pixels, date shifts, or UID references.

## [0.1.0] - 2026-07-19

### Added

- Read-only recursive scanning of DICOM files and directories.
- The built-in `research-release-v0.1` profile for direct identifier,
  pseudonym-format, private-tag, and unreadable-file findings.
- Redaction-safe JSON, CSV, and MultiQC-compatible audit outputs.
- The `dicomqc demo` command with synthetic DICOM fixtures.
- The `dicomqc --version` command.
- Docusaurus documentation covering installation, reporting, remediation,
  architecture, and an MS MRI release workflow.
- Automated tests with a 95% coverage gate and trusted-publishing workflows for
  TestPyPI and PyPI.

### Known limitations

- This alpha release audits metadata and never modifies DICOM files.
- Pixel data, burned-in text, and facial features are not inspected.
- The built-in profile does not certify DICOM PS3.15, BIDS, HIPAA, or GDPR
  compliance.

[0.3.0]: https://github.com/CNAG-Biomedical-Informatics/dicomqc/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/CNAG-Biomedical-Informatics/dicomqc/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/CNAG-Biomedical-Informatics/dicomqc/tree/v0.1.0
