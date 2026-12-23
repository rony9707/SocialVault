import { GlobalConfig } from "../common/interface/globalConfig.interface";

export const globalConfig:GlobalConfig = {
  debugMode: true,
  enableLoginAPI: true,  //POST /login
  enableImageUploadAPI: true,  //POST /uploadImage
  enableCreateGroupAPI: true,  //POST /createGroup
  enableGetGroupsAPI: true,    //GET /getGroups
  enableDeleteGroupAPI: true,  //DELETE /deleteGroup  
  enableModifyGroupAPI: true,  //PUT /modifyGroup
  enableUserSearchAPI: true,   //GET /usersearch
};