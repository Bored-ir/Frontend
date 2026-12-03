import { apiRequest } from '../../../shared/api/http';
import { invalidResponse, validateResponse } from '../../../shared/api/validate-response';
import {
  accessInput,
  accessResponse,
  burndownFilters,
  burndownSchema,
  reportInput,
  reportSchema,
  type BurndownAccess,
  type BurndownFilters,
  type ReportInput,
} from './burndown-schemas';

const path = (board: number) => `/api/burndown/boards/${board}/`;
const query = (sprint: number, filters: BurndownFilters) => ({
  sprint_number: sprint,
  ...burndownFilters.parse(filters),
});

export const burndownApi = {
  async get(board: number, sprint: number, filters: BurndownFilters, signal: AbortSignal) {
    const result = validateResponse(
      burndownSchema,
      await apiRequest(path(board), {
        auth: 'protected',
        query: query(sprint, filters),
        signal,
      }),
    );
    if (
      result.board_id !== board ||
      result.sprint.number !== sprint ||
      result.entries.some(
        (entry) =>
          (filters.member_id !== undefined && entry.member_id !== filters.member_id) ||
          (filters.date_from && entry.report_date < filters.date_from) ||
          (filters.date_to && entry.report_date > filters.date_to),
      )
    )
      invalidResponse();
    return result;
  },
  async report(board: number, sprint: number, member: number, input: ReportInput) {
    const body = reportInput.parse(input);
    const report = validateResponse(
      reportSchema,
      await apiRequest(path(board), {
        auth: 'protected',
        method: 'POST',
        query: { sprint_number: sprint },
        body,
      }),
    );
    if (report.report_date !== body.report_date || report.member_id !== member) invalidResponse();
    return report;
  },
  async access(board: number, sprint: number, access: BurndownAccess) {
    const body = accessInput.parse({ sprint_number: sprint, access_state: access });
    const result = validateResponse(
      accessResponse,
      await apiRequest(`${path(board)}access/`, {
        auth: 'protected',
        method: 'PATCH',
        body,
      }),
    );
    if (result.board_id !== board || result.sprint_number !== sprint) invalidResponse();
    return result;
  },
  async exportCsv(board: number, sprint: number, filters: BurndownFilters, signal: AbortSignal) {
    const file = await apiRequest(`${path(board)}export.csv`, {
      auth: 'protected',
      response: 'csv',
      query: query(sprint, filters),
      signal,
    });
    return file instanceof Blob ? file : invalidResponse();
  },
};
