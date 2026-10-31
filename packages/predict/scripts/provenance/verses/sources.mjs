/**
 * Every verse the M3b rules cite, read in this session (2026-10-20) from:
 * - BPHS: sanskrit/raw_etexts@1ee0342b jyotiSham/parashara_hora_shastra.md (e-text numbering)
 * - BJ: wujastyk/GRETIL-mirror@0baf718 .../8_jyot/brhajj_u.htm (GRETIL's own verse ids)
 *
 * `verbatim` is the e-text exactly (line breaks joined with one space), garbling included.
 * `sa` is our normalised reading; `normalisation` says what was corrected. The
 * translations are ours (CC BY-SA 4.0). BJ is quoted in the GRETIL file's IAST
 * (the file has no Devanagari); its '.' word separators are shown as spaces or hyphens.
 */

export const RETRIEVED = '2026-10-20';

export const BPHS = {
  text: 'Brihat Parashara Hora Shastra',
  url: 'https://github.com/sanskrit/raw_etexts/blob/1ee0342b08fd823dcc7e4261cf43a3b8e4b6cc91/jyotiSham/parashara_hora_shastra.md',
  commit: '1ee0342b08fd823dcc7e4261cf43a3b8e4b6cc91',
  licence: 'none stated (no LICENSE file or licence line in repository, checked 2026-10-20)',
  scheme: 'etext:sanskrit/raw_etexts@1ee0342b',
};

export const BJ = {
  text: 'Brihat Jataka',
  url: 'https://github.com/wujastyk/GRETIL-mirror/blob/0baf718d8e450821eb0403c03aacc9a4a82316d7/gretil.sub.uni-goettingen.de/gretil/1_sanskr/6_sastra/8_jyot/brhajj_u.htm',
  commit: '0baf718d8e450821eb0403c03aacc9a4a82316d7',
  licence:
    'File header: "THIS GRETIL TEXT FILE IS FOR REFERENCE PURPOSES ONLY! COPYRIGHT AND TERMS OF USAGE AS FOR SOURCE FILE."',
  scheme: 'etext:wujastyk/GRETIL-mirror@0baf718 brhajj_u.htm',
};
