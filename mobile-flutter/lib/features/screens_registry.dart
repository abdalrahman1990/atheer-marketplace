enum MiqadAppRole {
  influencer,
  talentManager,
  companyOwner,
  companyCampaign,
  companyFinance,
}

class RoleScreenPermissions {
  static bool canModifyPayoutAccount(MiqadAppRole role) =>
      role == MiqadAppRole.influencer;

  static bool canExecutePayment(MiqadAppRole role) =>
      role == MiqadAppRole.companyOwner || role == MiqadAppRole.companyFinance;

  static bool canBookOrApproveDraft(MiqadAppRole role) =>
      role == MiqadAppRole.companyOwner || role == MiqadAppRole.companyCampaign;
}
