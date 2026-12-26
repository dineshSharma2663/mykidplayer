import readXlsxFile from 'read-excel-file/universal';
import writeXlsxFile from 'write-excel-file/universal';

import type { Video } from '../../domain/entities/Video';
import type { SheetCodec } from '../../domain/ports';
import { rowsToVideos, videosToRows, type CellValue } from './sheetColumns';

type OutCell = { value?: string | number | boolean; type?: typeof String; formula?: string; fontWeight?: 'bold'; color?: string; backgroundColor?: string } | null;

/** .xlsx reader/writer. Reads the sheet that has a video_id column ("All Videos" first). */
export class XlsxSheetCodec implements SheetCodec {
  readonly fileExtension = 'xlsx';
  readonly mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

  async parse(file: ArrayBuffer): Promise<Video[]> {
    const sheets = await readXlsxFile(file);
    const ordered = [...sheets].sort((a, b) => Number(b.sheet === 'All Videos') - Number(a.sheet === 'All Videos'));
    for (const s of ordered) {
      const videos = rowsToVideos(s.data as CellValue[][]);
      if (videos.length) return videos;
    }
    throw new Error('No sheet with a video_id column was found.');
  }

  async build(videos: Video[]): Promise<Blob> {
    const sheet = (name: string, list: Video[]) => {
      const { headers, rows, formulaColumn } = videosToRows(list);
      const header: OutCell[] = headers.map((h) => ({ value: h, fontWeight: 'bold', color: '#FFFFFF', backgroundColor: '#C0392B' }));
      const body: OutCell[][] = rows.map((r) =>
        r.map((c, i) => {
          if (i === formulaColumn && typeof c === 'string' && c) return { formula: `IMAGE("${c}")`, type: String };
          if (c == null || c === '') return null;
          return { value: c instanceof Date ? c.toISOString() : c };
        }),
      );
      return {
        sheet: name,
        data: [header, ...body],
        stickyRowsCount: 1,
        columns: headers.map((h) => ({ width: h === 'title' ? 60 : h === 'thumbnail_preview' ? 22 : Math.max(10, h.length + 2) })),
      };
    };
    return writeXlsxFile(
      [
        sheet('All Videos', videos),
        sheet('Shorts', videos.filter((v) => v.kind === 'short')),
        sheet('Regular Videos', videos.filter((v) => v.kind === 'video')),
      ] as never,
    ).toBlob();
  }
}
