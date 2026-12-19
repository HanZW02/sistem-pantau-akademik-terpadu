import { supabase } from '../lib/supabase';
import type { Mahasiswa, Ukt } from '../types/sipadu';

function generateSecureHex(byteLength = 10): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
}

/**
 FR-01 / SD-03a:
 1. Nonaktifkan seluruh token aktif lama milik mahasiswa target.
 2. Buat token acak baru (cryptographically secure) dan simpan ke DB.
 3. Kembalikan token asli HANYA jika kedua proses DB berhasil.
 */
export async function generateParentToken(
  targetMahasiswa: Mahasiswa,
  createdByUserId: number | null
): Promise<string> {
  const nowIso = new Date().toISOString();
  const year = new Date().getFullYear();
  const sanitizedNim = targetMahasiswa.nim.replace(/[^A-Za-z0-9]/g, '').slice(-6);
  const tokenString = `SIPADU-${year}-${sanitizedNim}-${generateSecureHex(8)}`;

  const { error: revokeError } = await supabase
    .from('parent_access_tokens')
    .update({ is_active: false, revoked_at: nowIso })
    .eq('mahasiswa_id', targetMahasiswa.id)
    .eq('is_active', true);

  if (revokeError) {
    throw new Error(`Gagal menonaktifkan token lama: ${revokeError.message}`);
  }

  const { error: insertError } = await supabase.from('parent_access_tokens').insert({
    mahasiswa_id: targetMahasiswa.id,
    created_by: createdByUserId,
    token: tokenString,
    is_active: true,
  });

  if (insertError) {
    throw new Error(`Gagal menyimpan token baru: ${insertError.message}`);
  }

  return tokenString;
}

/**
 FR-01 / SD-03b: Mencabut (revoke) token aktif tertentu.
 */
export async function revokeParentToken(tokenId: number): Promise<string> {
  const nowIso = new Date().toISOString();
  const { error } = await supabase
    .from('parent_access_tokens')
    .update({ is_active: false, revoked_at: nowIso })
    .eq('id', tokenId);

  if (error) {
    throw new Error(`Token gagal dicabut: ${error.message}`);
  }

  return nowIso;
}

/**
 FR-10: Update cepat status pembayaran UKT.
 */
export async function updateUktStatus(
  uktId: number,
  newStatus: Ukt['status']
): Promise<{ status: Ukt['status']; tanggal_bayar: string | null }> {
  const tanggalBayar = newStatus === 'lunas' ? new Date().toISOString().split('T')[0] : null;
  const { error } = await supabase
    .from('ukt')
    .update({ status: newStatus, tanggal_bayar: tanggalBayar })
    .eq('id', uktId);

  if (error) {
    throw new Error(`Status UKT gagal diperbarui: ${error.message}`);
  }

  return { status: newStatus, tanggal_bayar: tanggalBayar };
}