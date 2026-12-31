import { SheetsAdapter, toBool, toStr } from '../repositories/sheetsAdapter';

export interface MemberDirectoryItem {
  personId: string;
  mId: string;
  firstName: string;
  lastName: string;
  nickname: string;
  displayName: string;
  memberNote: string;
}

export interface ActiveFollowerLeader {
  personId: string;
  followerMId: string;
  displayName: string;
  nickname: string;
  roleLevel: string;
}

/**
 * PersonResolver (ADR-011):
 * Central bidirectional resolver between Internal `Person_ID` and User-Facing `M_ID` / `V_ID`.
 */
export class PersonResolver {
  private readonly memberByPersonId = new Map<string, MemberDirectoryItem>();
  private readonly memberByMId = new Map<string, MemberDirectoryItem>();

  constructor(private readonly adapter: SheetsAdapter) {
    const memberRows = this.adapter.listRows<Record<string, unknown>>('CORE_MEMBERS', '01_Members');
    for (const row of memberRows) {
      const personId = toStr(row.Person_ID);
      const mId = toStr(row.M_ID).toUpperCase();
      if (!personId || !mId) continue;

      const firstName = toStr(row.First_Name);
      const lastName = toStr(row.Last_Name);
      const nickname = toStr(row.Nickname);
      const fullName = [firstName, lastName].filter(Boolean).join(' ').trim();
      const displayName = nickname
        ? `${fullName || nickname} (${nickname})`
        : fullName || mId;

      const item: MemberDirectoryItem = {
        personId,
        mId,
        firstName,
        lastName,
        nickname,
        displayName,
        memberNote: toStr(row.Member_Note),
      };
      this.memberByPersonId.set(personId, item);
      this.memberByMId.set(mId, item);
    }
  }

  getMemberByPersonId(personId: string): MemberDirectoryItem | null {
    return this.memberByPersonId.get(personId.trim()) ?? null;
  }

  getMemberByMId(mId: string): MemberDirectoryItem | null {
    return this.memberByMId.get(mId.trim().toUpperCase()) ?? null;
  }

  /**
   * Lists active `FOLLOWER` leaders from `05_Leadership_Roles` joined with `01_Members` (ADR-012).
   */
  listActiveFollowers(): ActiveFollowerLeader[] {
    const roleRows = this.adapter.listRows<Record<string, unknown>>(
      'CORE_MEMBERS',
      '05_Leadership_Roles',
    );
    const seenPersonIds = new Set<string>();
    const followers: ActiveFollowerLeader[] = [];

    for (const row of roleRows) {
      if (!toBool(row.Is_Active)) continue;
      if (toStr(row.Role_Type).toUpperCase() !== 'FOLLOWER') continue;

      const personId = toStr(row.Person_ID);
      if (!personId || seenPersonIds.has(personId)) continue;

      const member = this.getMemberByPersonId(personId);
      if (!member) continue;

      seenPersonIds.add(personId);
      followers.push({
        personId,
        followerMId: member.mId,
        displayName: member.displayName,
        nickname: member.nickname,
        roleLevel: toStr(row.Role_Level) || 'Follower',
      });
    }

    return followers.sort((a, b) => a.displayName.localeCompare(b.displayName, 'th'));
  }
}
